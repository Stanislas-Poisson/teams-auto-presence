// A fake Teams page and its presence service, on a local server: the extension (made to also work on http://localhost)
// takes the token of the page and forces the status, and the calls it makes are kept for the tests to read.
import http from 'node:http'

const PAGE = `<!doctype html>
<html><head><meta charset="utf-8"><title>Fake Teams</title></head>
<body>
<p id="ready">waiting</p>
<script>
  // The extension reads the URL to know it is on Teams, so the path carries the host name.
  const base = location.origin + '/teams.microsoft.com';

  // What Teams does: a request with the headers of the session.
  window.__traffic = () => fetch(base + '/api/ping', {
    headers: { 'x-skypetoken': 'fake-skype-token', 'x-ms-endpoint-id': 'endpoint-1', 'x-ms-session-id': 'session-1' },
  });

  // What a click in the presence menu of Teams does.
  window.__manualPresence = () => fetch(base + '/ups/global/v1/me/forceavailability/', {
    method: 'PUT',
    headers: { 'content-type': 'application/json', 'x-skypetoken': 'fake-skype-token' },
    body: JSON.stringify({ availability: 'Busy' }),
  });

  window.__traffic().then(() => { document.getElementById('ready').textContent = 'ready'; });
</script>
</body></html>`

export async function startFakeTeams() {
  // The presence calls received, from the extension or from the page.
  const presenceCalls = []

  const server = http.createServer((request, response) => {
    const chunks = []
    request.on('data', (chunk) => chunks.push(chunk))
    request.on('end', () => {
      const body = Buffer.concat(chunks).toString('utf8')

      if (
        request.url.includes('/ups/global/v1/me/forceavailability/') &&
        request.method === 'PUT'
      ) {
        presenceCalls.push({
          headers: request.headers,
          body: body ? JSON.parse(body) : null,
        })
        response
          .writeHead(200, { 'content-type': 'application/json' })
          .end('{}')

        return
      }

      if (request.url.startsWith('/teams.microsoft.com/')) {
        response
          .writeHead(200, { 'content-type': 'application/json' })
          .end('{}')

        return
      }

      if (request.url === '/teams.html') {
        response.writeHead(200, { 'content-type': 'text/html' }).end(PAGE)

        return
      }

      response.writeHead(404).end()
    })
  })

  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
  const { port } = server.address()

  return {
    url: `http://localhost:${port}/teams.html`,
    presenceCalls,
    close: () => new Promise((resolve) => server.close(resolve)),
  }
}
