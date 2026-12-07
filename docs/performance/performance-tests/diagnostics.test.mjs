import {test} from 'node:test';
import assert from 'node:assert/strict';
import {databaseDiagnostics} from './diagnostics.mjs';
test('successful query preserves the result and arguments',async()=>{
 const records=[],args={where:{id:'synthetic'}};const query=databaseDiagnostics(records,()=> 'r').query.$allOperations;
 assert.equal(await query({model:'Device',operation:'findUnique',args,query:async value=>{assert.equal(value,args);return 17}}),17);assert.deepEqual(records,[]);
});
test('failure retains request identity, Prisma and SQL code without secret query data',async()=>{
 const records=[],failure=Object.assign(new Error('SQL and password=secret-value'),{code:'P2010',meta:{code:'1205',message:'secret-value',target:['some_id']}});
 const query=databaseDiagnostics(records,()=> 'request-1').query.$allOperations;
 await assert.rejects(query({operation:'$queryRaw',args:['secret-value'],query:async()=>{throw failure}}),e=>e===failure);
 assert.equal(records[0].requestId,'request-1');assert.equal(records[0].prismaCode,'P2010');assert.equal(records[0].meta_code,'1205');assert.equal(records[0].meta_target,'some_id');assert(!JSON.stringify(records).includes('secret-value'));
});
