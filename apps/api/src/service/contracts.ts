import {z} from "zod";
const id=z.uuid();
export const assessment = z
  .object({
    occurrenceId: id,
    outcome: z.enum(["OK", "MINOR", "MAJOR", "INFO"]),
    comment: z.string().trim().max(1000).default(""),
    serviceMode: z.enum(["NONE", "INTERNAL", "EXTERNAL"]).default("NONE"),
  })
  .strict();
export const reviewInput = z
  .object({
    id,
    expectedRevision: z.number().int().nonnegative(),
    state: z.enum(["REVIEWED", "ARCHIVED"]),
    comment: z.string().trim().max(4000).default(""),
    assessments: z
      .array(assessment)
      .max(500)
      .refine((a) => new Set(a.map((i) => i.occurrenceId)).size === a.length),
  })
  .strict();
export const serviceQuery = z
  .object({
    plantId: id,
    inspectionId:id.optional(),
    page: z.coerce.number().int().min(1).max(1000000).optional(),
  })
  .strict();
const review = z.object({
  id,
  inspectionId: id,
  revision: z.number(),
  state: z.string(),
  comment: z.string(),
  actorId: id,
  actorName: z.string(),
  createdAt: z.string(),
  assessments: z.array(assessment),
});

export const plantQuery = z.object({plantId:id}).strict();
export const inspectionSubmit = z.object({
 id, plantId:id, items:z.array(z.object({faultId:id,expectedVersion:z.number().int().positive(),repaired:z.boolean(),note:z.string().trim().max(1000)}).strict()).min(1).max(500).refine(a=>new Set(a.map(i=>i.faultId)).size===a.length),
}).strict();
const caseView=z.object({id,inspectionId:id,occurrenceId:id,reviewId:id,plantId:id,taskGroupId:id,severity:z.enum(["MINOR","MAJOR"]),serviceMode:z.enum(["INTERNAL","EXTERNAL"]),note:z.string(),state:z.string(),version:z.number(),createdAt:z.string(),title:z.string(),deviceName:z.string(),reporterName:z.string(),operatorValue:z.string(),canRepair:z.boolean()});
const inspectionItemView=z.object({id,faultId:id,reviewId:id,faultVersion:z.number(),severity:z.string(),serviceMode:z.string(),reviewNote:z.string(),repaired:z.boolean(),note:z.string(),title:z.string(),deviceName:z.string()});
const inspectionView=z.object({id,plantId:id,actorId:id,actorName:z.string(),createdAt:z.string(),items:z.array(inspectionItemView)});
export const serviceContracts = [
 {operationId:"getReportReviews",method:"get",path:"/inspections/{id}/reviews",response:z.object({canReview:z.boolean(),restricted:z.boolean().optional(),items:z.array(review)})},
 {operationId:"reviewReport",method:"post",path:"/inspections/{id}/reviews",body:reviewInput,response:z.object({id})},
 {operationId:"listServiceCases",method:"get",path:"/service-cases",query:plantQuery,response:z.array(caseView)},
 {operationId:"submitServiceInspection",method:"post",path:"/service-inspections",body:inspectionSubmit,response:z.object({id})},
 {operationId:"listServiceInspections",method:"get",path:"/service-inspections",query:serviceQuery.pick({plantId:true,page:true,inspectionId:true}),response:z.object({page:z.number(),total:z.number(),items:z.array(inspectionView)})},
 {operationId:"listNotifications",method:"get",path:"/plants/{id}/notifications",response:z.array(z.object({id,eventId:id,kind:z.string(),state:z.string(),attempts:z.number(),lastError:z.string().nullable(),createdAt:z.string()}))},
] as const;
