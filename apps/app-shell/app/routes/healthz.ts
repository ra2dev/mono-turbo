// Liveness: the process is up and rendering. There is no database or upstream
// service to check, so this is all a probe can mean.
export function loader() {
  return Response.json(
    { status: 'ok' },
    { headers: { 'Cache-Control': 'no-store' } }
  )
}
