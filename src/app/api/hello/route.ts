import type { NextRequest } from 'next/server'
import { getCloudflareContext } from '@opennextjs/cloudflare'

// In the OpenNext worker you can use bindings via getCloudflareContext().env
// (for more details see: https://opennext.js/cloudflare/bindings)
export async function GET(request: NextRequest) {
  let responseText = 'Hello World'

  // KV Example:
  // const myKv = getCloudflareContext().env.MY_KV_NAMESPACE
  // await myKv.put('suffix', ' from a KV store!')
  // const suffix = await myKv.get('suffix')
  // responseText += suffix

  return new Response(responseText)
}
