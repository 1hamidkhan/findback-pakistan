export interface HealthResponse { status:string; service:string; phase:number }
export interface DbHealthResponse { database:string; dialect?:string; tables:string[]; table_count:number; error?:string }
