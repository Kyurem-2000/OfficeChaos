import { allItems, PLAY_POINTS, WELCOME_POINTS } from '../data/catalog.js'

export const balance = (wallet, stats) => WELCOME_POINTS + (stats?.total || 0) + (wallet?.bonus || 0) + (wallet?.solo?.total || 0) - (wallet?.spent || 0) + (wallet?.play?.hours || 0) * PLAY_POINTS
export const owns = (id, wallet, admin) => allItems[id].adminOnly ? admin : allItems[id].price === 0 || Boolean(wallet?.owned?.[id])
