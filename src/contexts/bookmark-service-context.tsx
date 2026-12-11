import type React from "react";
import { createContext, useContext, useEffect, useRef, useState } from "react";

const BOOKMARK_SERVICE_URL = "https://ffsync-ocodo.hub";

interface BookmarkServiceContextValue {
  available: boolean;
  deleteBookmark: (bookmarkId: string, folderId: string) => Promise<void>;
  moveBookmark: (bookmarkId: string, sourceFolderId: string, destinationFolderId: string) => Promise<void>;
}

const BookmarkServiceContext = createContext<BookmarkServiceContextValue | undefined>(undefined);

const checkServiceAvailability = async (): Promise<boolean> => {
  try {
    const response = await fetch(`${BOOKMARK_SERVICE_URL}/health`, { cache: "no-store" });
    if (!response.ok) {
      throw new Error(`Health check failed (HTTP ${response.status})`);
    }
    return true;
  } catch (error) {
    console.warn("Firefox Sync bookmark service is unavailable.", error);
    return false;
  }
};

const postBookmarkAction = async (action: "delete" | "move", payload: Record<string, string>) => {
  const response = await fetch(`${BOOKMARK_SERVICE_URL}/bookmarks/${action}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    throw new Error(`Bookmark ${action} failed (HTTP ${response.status})`);
  }
};

export const BookmarkServiceProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [available, setAvailable] = useState(false);
  const availabilityCheck = useRef<Promise<boolean> | null>(null);

  useEffect(() => {
    availabilityCheck.current ??= checkServiceAvailability();
    let active = true;
    void availabilityCheck.current.then((isAvailable) => {
      if (active) setAvailable(isAvailable);
    });
    return () => {
      active = false;
    };
  }, []);

  const deleteBookmark = async (bookmarkId: string, folderId: string) => {
    await postBookmarkAction("delete", { bookmarkId, folderId });
  };

  const moveBookmark = async (bookmarkId: string, sourceFolderId: string, destinationFolderId: string) => {
    await postBookmarkAction("move", { bookmarkId, sourceFolderId, destinationFolderId });
  };

  return (
    <BookmarkServiceContext.Provider value={{ available, deleteBookmark, moveBookmark }}>
      {children}
    </BookmarkServiceContext.Provider>
  );
};

export const useBookmarkService = (): BookmarkServiceContextValue => {
  const context = useContext(BookmarkServiceContext);
  if (!context) {
    throw new Error("useBookmarkService must be used within a BookmarkServiceProvider");
  }
  return context;
};
