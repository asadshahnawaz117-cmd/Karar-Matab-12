import type { IncomingMessage, ServerResponse } from 'node:http';
import { handleAdminStatus } from '../admin-auth.ts';

type ApiRes = ServerResponse & {
  status?: (code: number) => ApiRes;
  json?: (payload: unknown) => void;
};

type ApiReq = IncomingMessage & {
  body?: unknown;
  method?: string;
  headers: IncomingMessage['headers'];
};

export default async function handler(req: ApiReq, res: ApiRes): Promise<void> {
  await handleAdminStatus(req, res);
}
