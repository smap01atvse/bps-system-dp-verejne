import {MailContext,mailTemplate,publicAppUrl} from "./mail-template";
import { randomUUID } from "node:crypto";
import { Database } from "../database";
import { serializable } from "../transaction";
import { z } from "zod";
export type Mail = { objectId: string; tenantId: string; kind: string; eventId: string; context?:MailContext };
export type Transport = (mail: Mail) => Promise<void>;
export const mailConfig = z.object({
  MAIL_TENANT_ID: z.uuid(),
  MAIL_CLIENT_ID: z.uuid(),
  MAIL_CLIENT_SECRET: z.string().min(1),
  MAIL_SENDER: z.email(),

});
/** No SDK, secrets or Graph responses are logged. 202 means accepted, not delivered. */
export function graphTransport(
  env: NodeJS.ProcessEnv,
  request: typeof fetch = fetch,
): Transport {
  const config = mailConfig.safeParse(env);
  if (!config.success) {
    // Field names only; never print Zod's input, environment values or credentials.
    const fields = [...new Set(config.error.issues.map(i => String(i.path[0])))].sort();
    throw new Error(`MAIL_CONFIG_INVALID:${fields.join(',')}`);
  }
  const c = config.data;
  const appUrl=publicAppUrl(env.APP_PUBLIC_URL,env.NODE_ENV==="production");
  return async (mail) => {
    if (mail.tenantId.toLowerCase() !== c.MAIL_TENANT_ID.toLowerCase())
      throw new Error("MAIL_RECIPIENT_TENANT_MISMATCH");
    if (!z.uuid().safeParse(mail.objectId).success)
      throw new Error("MAIL_RECIPIENT_ID_INVALID");
    const auth = await request(
      `https://login.microsoftonline.com/${c.MAIL_TENANT_ID}/oauth2/v2.0/token`,
      {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({
          client_id: c.MAIL_CLIENT_ID,
          client_secret: c.MAIL_CLIENT_SECRET,
          scope: "https://graph.microsoft.com/.default",
          grant_type: "client_credentials",
        }),
        signal: AbortSignal.timeout(10000),
      },
    );
    if (!auth.ok) throw new Error(`MAIL_AUTH_HTTP_${auth.status}`);
    const body = z
      .object({ access_token: z.string().min(1) })
      .parse(await auth.json());
    // Address follows the current directory account, including users who have not
    // signed in recently. UPN is deliberately not guessed as a deliverable address.
    const profileResponse = await request(
      `https://graph.microsoft.com/v1.0/users/${encodeURIComponent(mail.objectId)}?$select=id,mail`,
      { headers: { Authorization: `Bearer ${body.access_token}` }, signal: AbortSignal.timeout(10000) },
    );
    if (!profileResponse.ok) throw new Error(`MAIL_DIRECTORY_HTTP_${profileResponse.status}`);
    const profile = z.object({id:z.uuid(),mail:z.string().nullable()}).safeParse(await profileResponse.json());
    if (!profile.success || profile.data.id.toLowerCase() !== mail.objectId.toLowerCase())
      throw new Error("MAIL_DIRECTORY_RESPONSE_INVALID");
    const address = z.email().safeParse(profile.data.mail);
    if (!address.success) throw new Error("MAIL_RECIPIENT_ADDRESS_MISSING");
    const recipient = address.data;
    const template=mailTemplate(mail,appUrl);
    const response = await request(
      `https://graph.microsoft.com/v1.0/users/${encodeURIComponent(c.MAIL_SENDER)}/sendMail`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${body.access_token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          message: {
            subject: template.subject,
            body: {contentType:"HTML",content:template.html},
            toRecipients: [{ emailAddress: { address: recipient } }],
          },
        }),
        signal: AbortSignal.timeout(10000),
      },
    );
    if (response.status !== 202)
      throw new Error(`MAIL_HTTP_${response.status}`);
  };
}
export async function dispatchNotifications(
  db: Database,
  send: Transport,
  now = () => new Date(),
) {
  let processed = 0, accepted = 0, failed = 0, suppressed = 0;
  const failureCodes: Record<string,number> = {};
  for (let n = 0; n < 50; n++) {
    const claimed = await serializable(db, async (tx) => {
      // Same rights lock as application mutations, released before the external request.
      await tx.$queryRaw`SELECT id FROM dbo.Bootstrap WITH(UPDLOCK,HOLDLOCK) WHERE id=1`;
      const at = now();
      await tx.notificationDelivery.updateMany({
        where: { state: "PROCESSING", attempts: 5, leaseUntil: { lt: at } },
        data: {
          state: "FAILED",
          lastError: "LAST_ATTEMPT_UNCERTAIN",
          leaseUntil: null,
          leaseToken: null,
        },
      });
      const row = await tx.notificationDelivery.findFirst({
        where: {
          attempts: { lt: 5 },
          OR: [
            {
              state: { in: ["PENDING", "FAILED"] },
              nextAttemptAt: { lte: at },
            },
            { state: "PROCESSING", leaseUntil: { lt: at } },
          ],
        },
        orderBy: [{ createdAt: "asc" }, { id: "asc" }],
      });
      if (!row) return null;
      const user = await tx.user.findUnique({
        where: { id: row.recipientId },
        include: {
          userPlants: {
            where: {
              active: true,
              plantId: row.plantId,
              plant: { active: true },
            },
          },
        },
      });
      const roleAllowed = ["SUPERVISOR","ADMIN"].includes(user?.roleCode ?? "");
      const plant = await tx.plant.findUnique({ where: { id: row.plantId } });
      if (
        !user?.active ||
        !roleAllowed ||
        !plant?.active ||
        (user.roleCode !== "ADMIN" && !user.userPlants.length)
      ) {
        await tx.notificationDelivery.update({
          where: { id: row.id },
          data: {
            state: "SUPPRESSED",
            lastError: "RECIPIENT_NO_LONGER_AUTHORIZED",
            leaseUntil: null,
            leaseToken: null,
          },
        });
        return { suppressed: true as const };
      }
      const event=await tx.notificationEvent.findUnique({where:{id:row.eventId}});
      let context:MailContext|undefined;
      if(event){
        let sourceId='',summary='';
        if(event.reviewId){const review=await tx.reportReview.findUnique({where:{id:event.reviewId}});if(review){sourceId=review.inspectionId;const items=JSON.parse(review.assessmentsJson) as {outcome:string;serviceMode:string}[];summary=`Potvrzené závažné závady vyžadující servis: ${items.filter(i=>i.outcome==='MAJOR'&&i.serviceMode!=='NONE').length}.`;}}
        else if(event.serviceInspectionId){sourceId=event.serviceInspectionId;const items=await tx.serviceInspectionItem.findMany({where:{serviceInspectionId:sourceId}});summary=`Opraveno: ${items.filter(i=>i.repaired).length}/${items.length}. Neopravené případy zůstávají k vyřešení.`;}
        if(sourceId)context={plantId:plant.id,plantName:plant.name,timeZone:plant.timeZone,occurredAt:event.createdAt.toISOString(),sourceId,summary};
      }
      const token = randomUUID(),
        attempt = row.attempts + 1;
      await tx.notificationDelivery.update({
        where: { id: row.id },
        data: {
          state: "PROCESSING",
          attempts: { increment: 1 },
          leaseToken: token,
          leaseUntil: new Date(at.getTime() + 120000),
        },
      });
      return {
        suppressed: false as const,
        row,
        objectId: user.objectId,
        tenantId: user.tenantId,
        context,
        attempt,
        token,
      };
    });
    if (!claimed) break;
    processed++;
    if (claimed.suppressed) { suppressed++; continue; }
    let state = "ACCEPTED",
      lastError: string | null = null;
    try {
      await send({
        objectId: claimed.objectId,
        tenantId: claimed.tenantId,
        context:claimed.context,
        kind: claimed.row.kind,
        eventId: claimed.row.eventId,
      });
    } catch (e) {
      state = "FAILED";
      lastError = safeMailError(e);
    }
    if (state === "ACCEPTED") accepted++; else { failed++; failureCodes[lastError!] = (failureCodes[lastError!]??0)+1; }
    await serializable(db, async (tx) => {
      const updated = await tx.notificationDelivery.updateMany({
        where: {
          id: claimed.row.id,
          leaseToken: claimed.token,
          state: "PROCESSING",
        },
        data: {
          state,
          lastError,
          leaseToken: null,
          leaseUntil: null,
          nextAttemptAt: new Date(
            now().getTime() + Math.min(60, 2 ** (claimed.attempt - 1)) * 60000,
          ),
        },
      });
      if (updated.count)
        await tx.notificationAttempt.create({
          data: {
            id: claimed.token,
            deliveryId: claimed.row.id,
            attempt: claimed.attempt,
            state,
            errorCode: lastError,
          },
        });
    });
  }
  return { processed, accepted, failed, suppressed, failureCodes };
}

/** Only a fixed vocabulary leaves the transport; provider bodies may contain PII. */
export function safeMailError(error: unknown): string {
  const message = error instanceof Error ? error.message : '';
  return /^(MAIL_(AUTH_HTTP_\d{3}|DIRECTORY_HTTP_\d{3}|HTTP_\d{3}|RECIPIENT_TENANT_MISMATCH|RECIPIENT_ID_INVALID|RECIPIENT_ADDRESS_MISSING|DIRECTORY_RESPONSE_INVALID))$/.test(message)
    ? message : 'MAIL_TRANSPORT_FAILED';
}
