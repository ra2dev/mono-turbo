import {
  createInstance,
  type ModuleFederation,
} from '@module-federation/runtime'
import { remotes } from './remotes'
import { shared } from './shared'

let instance: Promise<ModuleFederation> | undefined

function getInstance(): Promise<ModuleFederation> {
  instance ??= import.meta.env.SSR
    ? import('./server-instance').then((m) => m.createServerInstance())
    : Promise.resolve(createInstance({ name: 'host', remotes, shared }))
  return instance
}

export async function loadRemoteModule<T>(id: string): Promise<T> {
  const mf = await getInstance()
  const module = await mf.loadRemote<T>(id)
  if (!module) throw new Error(`Remote module "${id}" could not be loaded`)
  return module
}
