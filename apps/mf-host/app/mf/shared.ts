import * as React from 'react'
import * as ReactDOM from 'react-dom'
import * as ReactRouter from 'react-router'
import routerPackage from 'react-router/package.json'

// The host's own copies, offered to remotes so both sides use one instance.
// `react-router` must be one instance too: <Link> and <Routes> read the
// router context that the host's framework-mode router provides.
export const shared = {
  react: {
    version: React.version,
    lib: () => React,
    shareConfig: { singleton: true, requiredVersion: '^19.0.0' },
  },
  'react-dom': {
    version: ReactDOM.version,
    lib: () => ReactDOM,
    shareConfig: { singleton: true, requiredVersion: '^19.0.0' },
  },
  'react-router': {
    version: routerPackage.version,
    lib: () => ReactRouter,
    shareConfig: { singleton: true, requiredVersion: '^8.0.0' },
  },
}
