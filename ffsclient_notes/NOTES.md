# Firefox Sync client notes

Reference: [Mikescher/firefox-sync-client](https://github.com/Mikescher/firefox-sync-client), a Go CLI for Firefox Sync—not a browser SDK or an API contract for `ocodo-ffsync.hub`.

- **Authentication:** The CLI requires a login/session; its README says the session is stored locally in `~/.config/firefox-sync-client.secret`. [README](https://github.com/Mikescher/firefox-sync-client/blob/master/README.md)
- **Delete:** `bookmarks delete` soft-deletes the bookmark record and removes its ID from the parent folder’s children, then updates that parent. [Delete implementation](https://github.com/Mikescher/firefox-sync-client/blob/master/cli/impl/cliBookmarksDelete.go)
- **Reorder:** `bookmarks update --position` reorders an item within its existing parent; it does not change the bookmark’s parent. [Update implementation](https://github.com/Mikescher/firefox-sync-client/blob/master/cli/impl/cliBookmarksUpdate.go) [Parent-child helper](https://github.com/Mikescher/firefox-sync-client/blob/master/cli/impl/cliBookmarksBase.go)
- **Cross-folder move:** No direct move command is provided. A correct move needs coordinated updates to the bookmark’s `parentid`/`parentName` and both folders’ child lists. [Bookmark model](https://github.com/Mikescher/firefox-sync-client/blob/master/models/bookmarks.go)
- The client exposes lower-level encrypted record GET/PUT and soft-delete operations, but these are building blocks, not a move endpoint. [Sync client](https://github.com/Mikescher/firefox-sync-client/blob/master/syncclient/client.go)

Do not assume routes such as `/bookmarks/move` or `/bookmarks/delete`; agree on the prototype’s request contract before wiring the UI. No request has been made to the prototype.