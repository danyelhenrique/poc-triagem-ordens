import { api, type Users } from './api.js';
import { memoryRepo, pgRepo } from './repo.js';

const { OPERADOR_TOKEN, APROVADOR_TOKEN, DATABASE_URL, PORT = '3150', HOST = '127.0.0.1' } = process.env;
if (!OPERADOR_TOKEN || !APROVADOR_TOKEN) throw new Error('defina OPERADOR_TOKEN e APROVADOR_TOKEN');
const users: Users = { [OPERADOR_TOKEN]: { name: 'operador', role: 'operador' }, [APROVADOR_TOKEN]: { name: 'aprovador', role: 'aprovador' } };
api(DATABASE_URL ? await pgRepo(DATABASE_URL) : memoryRepo(), users).listen(Number(PORT), HOST, () => console.log(`http://${HOST}:${PORT}/casos`));
