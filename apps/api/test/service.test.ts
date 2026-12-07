import assert from 'node:assert/strict';
import {test} from 'node:test';
import {randomUUID} from 'node:crypto';
import {graphTransport,dispatchNotifications,safeMailError} from '../src/service/notifications';
import {memoryDb} from './service-test-db';
test("Graph resolves each authorized recipient's current mail by object ID, without static configuration", async () => {
  const oid=randomUUID(),tenantId=randomUUID(),env={MAIL_TENANT_ID:tenantId,MAIL_CLIENT_ID:randomUUID(),MAIL_CLIENT_SECRET:"unit-secret",MAIL_SENDER:"bps@example.invalid"};
  let email="first@example.invalid";
  const calls:{url:string;init:RequestInit|undefined}[]=[];
  const request=(async(url:URL|RequestInfo,init?:RequestInit)=>{
    const path=String(url); calls.push({url:path,init});
    if(path.includes('/oauth2/'))return Response.json({access_token:"token"});
    if(path.includes('?$select='))return Response.json({id:oid,mail:email});
    return new Response(null,{status:202});
  }) as typeof fetch;
  const send=graphTransport(env,request),mail={objectId:oid,tenantId,kind:"MAJOR_FAULT",eventId:randomUUID()};
  await send(mail);
  email="changed@example.invalid";
  await send(mail);
  assert.equal(calls.length,6);
  assert.equal(calls[1]!.url,`https://graph.microsoft.com/v1.0/users/${oid}?$select=id,mail`);
  assert.match(calls[2]!.url,/users\/bps%40example.invalid\/sendMail$/);
  assert.equal(JSON.parse(String(calls[2]!.init?.body)).message.toRecipients[0].emailAddress.address,"first@example.invalid");
  assert.equal(JSON.parse(String(calls[5]!.init?.body)).message.toRecipients[0].emailAddress.address,"changed@example.invalid");
  await assert.rejects(send({...mail,tenantId:randomUUID()}),/MAIL_RECIPIENT_TENANT_MISMATCH/);
  assert.equal(calls.length,6);
});
test("Graph rejects missing addresses and mismatched directory identities; provider bodies never leak",async()=>{
  const oid=randomUUID(),tenantId=randomUUID(),env={MAIL_TENANT_ID:tenantId,MAIL_CLIENT_ID:randomUUID(),MAIL_CLIENT_SECRET:"unit-secret",MAIL_SENDER:"bps@example.invalid"};
  const mail={objectId:oid,tenantId,kind:"MAJOR_FAULT",eventId:randomUUID()};
  for(const [profile,error] of [[{id:oid,mail:null},'MAIL_RECIPIENT_ADDRESS_MISSING'],[{id:oid,mail:'not-email'},'MAIL_RECIPIENT_ADDRESS_MISSING'],[{id:randomUUID(),mail:'wrong@example.invalid'},'MAIL_DIRECTORY_RESPONSE_INVALID']] as const){
    let calls=0;
    const request=(async()=>{calls++;return Response.json(calls===1?{access_token:'token'}:profile);}) as typeof fetch;
    await assert.rejects(graphTransport(env,request)(mail),new RegExp(error));assert.equal(calls,2);
  }
  for(const [stage,code] of [[1,'MAIL_AUTH_HTTP_401'],[2,'MAIL_DIRECTORY_HTTP_403'],[3,'MAIL_HTTP_403']] as const){
    let calls=0;
    const request=(async()=>{calls++;if(calls===stage)return new Response('secret-provider-error',{status:stage===1?401:403});return Response.json(calls===1?{access_token:'token'}:{id:oid,mail:'user@example.invalid'});}) as typeof fetch;
    await assert.rejects(graphTransport(env,request)(mail),new RegExp(`^Error: ${code}$`));
  }
  assert.equal(safeMailError(new Error('MAIL_DIRECTORY_HTTP_403')),'MAIL_DIRECTORY_HTTP_403');
  assert.equal(safeMailError(new Error('secret-provider-error')),'MAIL_TRANSPORT_FAILED');
  assert.throws(()=>graphTransport({...env,MAIL_CLIENT_SECRET:''}),/^Error: MAIL_CONFIG_INVALID:MAIL_CLIENT_SECRET$/);
});
test("notification outbox records failures, retries and suppresses revoked recipients without sending", async () => {
  const m = memoryDb(),
    row = {
      id: randomUUID(),
      eventId: randomUUID(),
      plantId: m.plant.id,
      recipientId: m.supervisorId,
      kind: "MAJOR_FAULT",
      state: "PENDING",
      attempts: 0,
      nextAttemptAt: new Date(0),
      leaseUntil: null,
      createdAt: new Date(),
    };
  m.rows.notificationDelivery!.push(row);
  let calls = 0;
  const summary=await dispatchNotifications(m.db, async () => {
    calls++;
    throw new Error("secret-token failure");
  });
  assert.deepEqual(summary,{processed:1,accepted:0,failed:1,suppressed:0,failureCodes:{MAIL_TRANSPORT_FAILED:1}});
  assert.equal(calls, 1);
  assert.equal(row.state, "FAILED");
  assert.equal(
    m.rows.notificationDelivery![0]!.lastError,
    "MAIL_TRANSPORT_FAILED",
  );
  await dispatchNotifications(
    m.db,
    async () => {
      calls++;
    },
    () => new Date(Date.now() + 600000),
  );
  assert.equal(row.state, "ACCEPTED");
  assert.equal(m.rows.notificationAttempt!.length, 2);
  assert.equal(
    m.rows.notificationAttempt![0]!.errorCode,
    "MAIL_TRANSPORT_FAILED",
  );
  assert.equal(m.rows.notificationAttempt![0]!.attempt, 1);
  m.rows.notificationDelivery!.push({
    ...row,
    id: randomUUID(),
    state: "PENDING",
    attempts: 0,
    nextAttemptAt: new Date(0),
  });
  m.rows.user!.find((u) => u.id === m.supervisorId)!.active = false;
  await dispatchNotifications(m.db, async () => {
    calls++;
  });
  assert.equal(calls, 2);
  assert.equal(m.rows.notificationDelivery!.at(-1)!.state, "SUPPRESSED");
});

test("last crashed mail attempt becomes an explicit unresolved failure instead of staying leased forever", async () => {
  const m = memoryDb();
  m.rows.notificationDelivery!.push({
    id: randomUUID(),
    eventId: randomUUID(),
    plantId: m.plant.id,
    recipientId: m.supervisorId,
    kind: "MAJOR_FAULT",
    state: "PROCESSING",
    attempts: 5,
    leaseUntil: new Date(0),
    createdAt: new Date(0),
  });
  let sends = 0;
  await dispatchNotifications(m.db, async () => {
    sends++;
  });
  assert.equal(sends, 0);
  assert.equal(m.rows.notificationDelivery![0]!.state, "FAILED");
  assert.equal(
    m.rows.notificationDelivery![0]!.lastError,
    "LAST_ATTEMPT_UNCERTAIN",
  );
});
