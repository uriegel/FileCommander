import { Columns } from "./Columns"
import { Item } from "./item"

export interface ItemsResult {
    columns: Columns
    items: Item[]
    pos: number
}

