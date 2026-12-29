import { allItems, WELCOME_POINTS } from '../data/catalog.js'

export const balance = (wallet, stats) => WELCOME_POINTS + (stats?.total || 0) + (wallet?.bonus || 0) + (wallet?.solo?.total || 0) - (wallet?.spent || 0)
export const owns = (id, wallet, admin) => allItems[id].adminOnly ? admin : admin || allItems[id].price === 0 || Boolean(wallet?.owned?.[id])
