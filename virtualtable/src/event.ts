interface Message {
    data: Event
}

interface Event {
    refresh?: boolean
    reload?: boolean
    changePath?: ChangePath
    toggleSelection?: boolean
    selectAllAbove?: boolean
    selectAllBeneath?: boolean
    selectAll?: boolean
    selectNone?: boolean
    deleteItems?: boolean
    rename?: boolean
    renameAsCopy?: boolean
    copy?: boolean
    move?: boolean
    adaptPath?: boolean
    execute?: boolean
    showProperties?: boolean
    openWith?: boolean
    showFavorites?: boolean
}

interface ChangePath {
    path: string
}