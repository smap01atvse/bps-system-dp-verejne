// Preserve typed database failure metadata; never persist query arguments, SQL, messages or stacks.
export function databaseDiagnostics(records, getRequestId) {
  return {query: {$allOperations: async ({model, operation, args, query}) => {
    try { return await query(args); }
    catch (error) {
      const record = {event:'database-exception',requestId:getRequestId(),operation,
        ...(model ? {model} : {}),errorType:error?.constructor?.name ?? 'UnknownError'};
      if (typeof error?.code === 'string' && /^P[0-9]{4}$/.test(error.code)) record.prismaCode=error.code;
      for (const key of ['code','constraint','target']) {
        const raw=error?.meta?.[key],value=Array.isArray(raw)?raw.join(','):raw;
        if ((typeof value==='string'||typeof value==='number') && /^[A-Za-z0-9_.,() -]{1,200}$/.test(String(value))) record['meta_'+key]=String(value);
      }
      records.push(record);
      throw error;
    }
  }}};
}
