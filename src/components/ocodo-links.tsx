import { OcodoLinksLoadingBar } from "@/components/ocodo-links-loading-bar";
import { LongPressAsyncJobTooltipButton } from "@/components/long-press-async-job-tooltip-button";
import { useOcodoLinks } from "@/contexts/ocodo-links-context";
import { ArrowRight, ArrowRightLeft, LoaderCircle, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { useState, type FC } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

interface OcodoLinksProps {
  folder: string
}

interface BookmarkMove {
  bookmarkId: string
  bookmarkName: string
  sourceFolderId: string
  sourceFolderName: string
  destinationFolderId: string
  destinationFolderName: string
}

export const OcodoLinks: FC<OcodoLinksProps> = ({ folder }) => {
  const {
    getBookmarksByFolderName,
    getAvailableFolders,
    findFolderRecursive,
    ocodoLinksRootFolder,
    loading,
    error,
    showFolderTitles,
    editMode,
    deleteBookmark,
    moveBookmark,
  } = useOcodoLinks();
  const [moveDialogBookmark, setMoveDialogBookmark] = useState<{ id: string; name: string } | null>(null);
  const [selectedDestinationId, setSelectedDestinationId] = useState("");
  const [pendingMove, setPendingMove] = useState<BookmarkMove | null>(null);
  const bookmarks = getBookmarksByFolderName(folder);
  const displayedBookmarks = folder.toLocaleLowerCase().startsWith("interesting") || folder.startsWith("pinned")
    ? [...bookmarks].reverse()
    : bookmarks;
  const currentFolder = ocodoLinksRootFolder
    ? findFolderRecursive(ocodoLinksRootFolder.children, folder)
    : undefined;
  const availableFolders = getAvailableFolders();
  const moveDestinations = currentFolder
    ? availableFolders.filter((destination) => destination.id !== currentFolder.id)
    : [];

  const confirmMove = () => {
    if (!moveDialogBookmark || !currentFolder) return;

    const destination = moveDestinations.find((candidate) => candidate.id === selectedDestinationId);
    if (!destination) return;

    const move: BookmarkMove = {
      bookmarkId: moveDialogBookmark.id,
      bookmarkName: moveDialogBookmark.name,
      sourceFolderId: currentFolder.id,
      sourceFolderName: currentFolder.name,
      destinationFolderId: destination.id,
      destinationFolderName: destination.name,
    };

    setMoveDialogBookmark(null);
    setSelectedDestinationId("");
    setPendingMove(move);
    void (async () => {
      try {
        await moveBookmark(move.bookmarkId, move.sourceFolderId, move.destinationFolderId);
        toast.success(`Moved ${move.bookmarkName} to ${move.destinationFolderName}`);
      } catch (cause) {
        toast.error(cause instanceof Error ? cause.message : "Could not move bookmark");
      } finally {
        setPendingMove(null);
      }
    })();
  };

  if (loading) {
    return <OcodoLinksLoadingBar />;
  }

  if (error) {
    return <div>Error loading links: {error.message}</div>;
  }

  if (!bookmarks || bookmarks.length === 0) {
    return <div>No links in {folder}</div>;
  }

  return (
    <>
      {showFolderTitles &&
        <div className={`text-3xl font-black tracking-tighter mb-2 capitalize cursor-default`}>
          {folder}
        </div>
      }
      <ul>
        {displayedBookmarks.map((bookmark) => (
          <li key={bookmark.id} className="group flex items-center justify-between gap-2 py-1">
            <a href={bookmark.href} target="_blank" rel="noreferrer" className="min-w-0 flex-1 truncate">
              {bookmark.name}
            </a>
            {editMode && currentFolder && (
              <div className="flex shrink-0 items-center gap-1 opacity-100 transition-opacity md:pointer-events-none md:opacity-0 md:group-hover:pointer-events-auto md:group-hover:opacity-100 md:group-focus-within:pointer-events-auto md:group-focus-within:opacity-100">
                <button
                  type="button"
                  aria-label={`Move ${bookmark.name} to another folder`}
                  disabled={moveDestinations.length === 0}
                  className="rounded-full p-1.5 text-foreground/70 hover:bg-foreground/10 hover:text-foreground disabled:opacity-50"
                  onClick={() => {
                    setSelectedDestinationId("");
                    setMoveDialogBookmark({ id: bookmark.id, name: bookmark.name });
                  }}
                >
                  <ArrowRightLeft aria-hidden="true" className="h-4 w-4" />
                </button>
                <LongPressAsyncJobTooltipButton
                  title={`Hold for 1 second to delete ${bookmark.name}`}
                  duration={1000}
                  fillColor="bg-destructive"
                  className="p-1 text-destructive hover:bg-destructive/10"
                  onLongPress={async () => {
                    try {
                      await deleteBookmark(bookmark.id, currentFolder.id);
                      toast.success(`Deleted ${bookmark.name}`);
                    } catch (cause) {
                      toast.error(cause instanceof Error ? cause.message : "Could not delete bookmark");
                    }
                  }}
                >
                  <Trash2 aria-hidden="true" className="h-4 w-4" />
                </LongPressAsyncJobTooltipButton>
              </div>
            )}
          </li>
        ))}
      </ul>
      <Dialog
        open={moveDialogBookmark !== null}
        onOpenChange={(open) => {
          if (!open) {
            setMoveDialogBookmark(null);
            setSelectedDestinationId("");
          }
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Move bookmark</DialogTitle>
            <DialogDescription>
              Choose a folder for {moveDialogBookmark?.name}.
            </DialogDescription>
          </DialogHeader>
          <div role="radiogroup" aria-label="Destination folder" className="flex max-h-64 flex-col gap-1 overflow-y-auto">
            {moveDestinations.map((destination) => (
              <label
                key={destination.id}
                className="flex cursor-pointer items-center gap-3 rounded-lg px-3 py-2 hover:bg-accent"
              >
                <input
                  type="radio"
                  name="bookmark-destination"
                  value={destination.id}
                  checked={selectedDestinationId === destination.id}
                  onChange={() => setSelectedDestinationId(destination.id)}
                />
                <span>{destination.name}</span>
              </label>
            ))}
            {moveDestinations.length === 0 && (
              <p className="text-sm text-muted-foreground">There are no other folders to move this bookmark to.</p>
            )}
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                setMoveDialogBookmark(null);
                setSelectedDestinationId("");
              }}
            >
              Cancel
            </Button>
            <Button disabled={!selectedDestinationId} onClick={confirmMove}>OK</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      <Dialog open={pendingMove !== null} onOpenChange={() => undefined}>
        <DialogContent
          showCloseButton={false}
          onEscapeKeyDown={(event) => event.preventDefault()}
          onPointerDownOutside={(event) => event.preventDefault()}
          onInteractOutside={(event) => event.preventDefault()}
          className="sm:max-w-sm"
        >
          <DialogHeader className="items-center text-center">
            <LoaderCircle aria-hidden="true" className="h-7 w-7 animate-spin text-foreground/60" />
            <DialogTitle>Moving bookmark</DialogTitle>
            <DialogDescription className="sr-only" aria-live="polite">
              {pendingMove ? `Moving ${pendingMove.bookmarkName}` : ""}
            </DialogDescription>
          </DialogHeader>
          {pendingMove && (
            <div className="flex flex-col items-center gap-2 text-center">
              <span className="font-semibold">{pendingMove.bookmarkName}</span>
              <span className="flex items-center gap-2 text-sm text-muted-foreground">
                {pendingMove.sourceFolderName}
                <ArrowRight aria-hidden="true" className="h-4 w-4" />
                {pendingMove.destinationFolderName}
              </span>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
};
