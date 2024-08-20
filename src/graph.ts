// Microsoft Graph com client credentials (app registrado no Entra ID)
export const graphOn = () => Boolean(process.env.GRAPH_TENANT_ID && process.env.GRAPH_CLIENT_ID && process.env.GRAPH_CLIENT_SECRET);

export async function graph(path: string, init: RequestInit = {}): Promise<Response> {
  const auth = await fetch(`https://login.microsoftonline.com/${process.env.GRAPH_TENANT_ID}/oauth2/v2.0/token`, {
    method: 'POST',
    body: new URLSearchParams({
      grant_type: 'client_credentials', scope: 'https://graph.microsoft.com/.default',
      client_id: process.env.GRAPH_CLIENT_ID!, client_secret: process.env.GRAPH_CLIENT_SECRET!,
    }),
  });
  if (!auth.ok) throw new Error(`Graph token ${auth.status}`);
  const { access_token } = (await auth.json()) as { access_token: string };
  const res = await fetch(`https://graph.microsoft.com/v1.0${path}`, { ...init, headers: { ...init.headers, authorization: `Bearer ${access_token}` } });
  if (!res.ok) throw new Error(`Graph ${res.status}`);
  return res;
}

// Permissão de aplicativo Mail.Send
export const sendMail = (from: string, to: string, subject: string, content: string) =>
  graph(`/users/${encodeURIComponent(from)}/sendMail`, {
    method: 'POST', headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ message: { subject, body: { contentType: 'Text', content }, toRecipients: [{ emailAddress: { address: to } }] } }),
  });
