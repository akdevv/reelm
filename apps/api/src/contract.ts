import type {
  Friendship,
  Item,
  List,
  ListEntry,
  Meta,
  MetaSeason,
  User,
  Watch,
} from "@reelm/shared";

import type {
  friendships,
  items,
  listEntries,
  lists,
  meta,
  metaSeasons,
  users,
  watches,
} from "@/schema";

/**
 * Drizzle owns the schema; shared owns the types the frontend reads. These assign
 * both ways, so adding, dropping or retyping a column fails to compile until the
 * shared type is updated too.
 */
type Row<T extends { $inferSelect: unknown }> = T["$inferSelect"];

const _user: User = null as unknown as Row<typeof users>;
const _userRow: Row<typeof users> = null as unknown as User;

const _friendship: Friendship = null as unknown as Row<typeof friendships>;
const _friendshipRow: Row<typeof friendships> = null as unknown as Friendship;

const _item: Item = null as unknown as Row<typeof items>;
const _itemRow: Row<typeof items> = null as unknown as Item;

const _list: List = null as unknown as Row<typeof lists>;
const _listRow: Row<typeof lists> = null as unknown as List;

const _listEntry: ListEntry = null as unknown as Row<typeof listEntries>;
const _listEntryRow: Row<typeof listEntries> = null as unknown as ListEntry;

const _meta: Meta = null as unknown as Row<typeof meta>;
const _metaRow: Row<typeof meta> = null as unknown as Meta;

const _season: MetaSeason = null as unknown as Row<typeof metaSeasons>;
const _seasonRow: Row<typeof metaSeasons> = null as unknown as MetaSeason;

const _watch: Watch = null as unknown as Row<typeof watches>;
const _watchRow: Row<typeof watches> = null as unknown as Watch;

void [
  _user,
  _userRow,
  _friendship,
  _friendshipRow,
  _item,
  _itemRow,
  _list,
  _listRow,
  _listEntry,
  _listEntryRow,
  _meta,
  _metaRow,
  _season,
  _seasonRow,
  _watch,
  _watchRow,
];
