import type React from 'react';
import { createContext, useContext, useEffect, useState, useCallback, useRef } from 'react';
import type { Dispatch, SetStateAction, RefObject } from 'react'
import { useLocalStorage } from 'react-use';
import { useBookmarkService } from '@/contexts/bookmark-service-context';

export interface Bookmark {
  type: "bookmark";
  name: string;
  href: string;
  id: string;
  tags?: string;
  add_date?: string;
  last_modified?: string;
  icon?: string;
  icon_uri?: string;
  children?: BookmarkItem[];
}

export interface Folder {
  type: "folder";
  name: string;
  id: string;
  add_date?: string;
  last_modified?: string;
  children: BookmarkItem[];
}

export interface Separator {
  type: "separator";
}

export type BookmarkItem = Bookmark | Folder | Separator;

interface OcodoLinksContextType {
  ocodoLinksRootFolder: Folder | null;
  loading: boolean;
  error: Error | null;
  findFolderRecursive: (items: BookmarkItem[], folderName: string) => Folder | undefined;
  getBookmarksByFolderName: (folderName: string) => Bookmark[];
  getAvailableFolders: () => Folder[];
  folders: string[] | undefined;
  setFolders: Dispatch<SetStateAction<string[] | undefined>>;
  selectFromAvailableFoldersRef: RefObject<HTMLDivElement | null>;
  selectFolders: boolean;
  toggleSelectFolders: (nextValue?: boolean) => void;
  showFolderTitles: boolean | undefined;
  setShowFolderTitles: (nextValue?: boolean) => void;
  editMode: boolean;
  setEditMode: Dispatch<SetStateAction<boolean>>;
  deleteBookmark: (bookmarkId: string, folderId: string) => Promise<void>;
  moveBookmark: (bookmarkId: string, sourceFolderId: string, destinationFolderId: string) => Promise<void>;
}

export const defaultFolders = [
  "quick-access",
  "hub-services",
  "frequent",
  "recipes",
  "interesting",
  "react-topics",
  "pinned-repos",
  "ai",
  "misc",
  "font-building",
  "books",
]

const OcodoLinksContext = createContext<OcodoLinksContextType | undefined>(undefined);

const updateFolder = (
  folder: Folder,
  folderId: string,
  updateChildren: (children: BookmarkItem[]) => BookmarkItem[],
): Folder => {
  if (folder.id === folderId) {
    return { ...folder, children: updateChildren(folder.children) };
  }
  return {
    ...folder,
    children: folder.children.map((item) =>
      item.type === "folder" ? updateFolder(item, folderId, updateChildren) : item
    ),
  };
};

export const OcodoLinksProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const {
    deleteBookmark: deleteBookmarkFromService,
    moveBookmark: moveBookmarkInService,
  } = useBookmarkService();
  const [folders, setFolders] = useLocalStorage<string[]>('folders', defaultFolders)
  const [ocodoLinksRootFolder, setOcodoLinksRootFolder] = useState<Folder | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<Error | null>(null);
  const selectFromAvailableFoldersRef = useRef<HTMLDivElement | null>(null);
  const [selectFolders, setSelectFolders] = useState(false)
  const toggleSelectFolders = useCallback((nextValue?: boolean) => {
    setSelectFolders((currentValue) => nextValue ?? !currentValue)
  }, [])
  const [editMode, setEditMode] = useState(false)
  const [showFolderTitles, setShowFolderTitles] = useLocalStorage<boolean | undefined>('show-folder-names', false);

  const findFolderRecursive = (items: BookmarkItem[], folderName: string): Folder | undefined => {
    for (const item of items) {
      if (item.type === 'folder') {
        if (item.name === folderName) {
          return item;
        }

        const nestedFind = findFolderRecursive(item.children, folderName);
        if (nestedFind) return nestedFind;
      }
    }
    return undefined;
  };

  useEffect(() => {
    const OCODO_LINKS_TARGET_FOLDER_TITLE = "ocodo-links";

    const fetchAndSetTargetFolder = async () => {
      try {
        const response = await fetch(`bookmarks.json?cachebust=${Date.now().toString(16)}`);
        if (!response.ok) {
          if (response.status === 404) {
            throw new Error('bookmarks data not available... waiting for update');
          } else {
            throw new Error(`HTTP error! status: ${response.status}`);
          }
        }

        const data: BookmarkItem[] = await response.json();
        console.log(`Bookmark Data`)
        console.log(data)
        const targetFolder = findFolderRecursive(data, OCODO_LINKS_TARGET_FOLDER_TITLE);

        if (targetFolder) {
          setOcodoLinksRootFolder(targetFolder);
        } else {
          setError(new Error(`Target folder "${OCODO_LINKS_TARGET_FOLDER_TITLE}" not found in bookmarks.json.`));
        }
      } catch (e) {
        setError(e instanceof Error ? e : new Error('Failed to fetch or process bookmarks'));
      } finally {
        setLoading(false);
      }
    };

    fetchAndSetTargetFolder();
  }, []);

  const getAvailableFolders = () => ocodoLinksRootFolder ? ocodoLinksRootFolder.children.filter((e) => e.type === 'folder') : []

  const getBookmarksByFolderName = useCallback((subFolderName: string): Bookmark[] => {
    if (!ocodoLinksRootFolder) {
      return [];
    }

    const targetSubFolder = findFolderRecursive(ocodoLinksRootFolder.children, subFolderName);

    if (!targetSubFolder) {
      return [];
    }

    const bookmarks: Bookmark[] = targetSubFolder.children.filter(
      (item): item is Bookmark => item.type === 'bookmark'
    );
    return bookmarks;
  }, [ocodoLinksRootFolder]);

  const deleteBookmark = useCallback(async (bookmarkId: string, folderId: string) => {
    await deleteBookmarkFromService(bookmarkId, folderId);
    setOcodoLinksRootFolder((root) =>
      root
        ? updateFolder(root, folderId, (children) =>
          children.filter((item) => item.type === "separator" || item.id !== bookmarkId)
        )
        : root
    );
  }, [deleteBookmarkFromService]);

  const moveBookmark = useCallback(async (
    bookmarkId: string,
    sourceFolderId: string,
    destinationFolderId: string,
  ) => {
    await moveBookmarkInService(bookmarkId, sourceFolderId, destinationFolderId);
    setOcodoLinksRootFolder((root) => {
      if (!root || sourceFolderId === destinationFolderId) return root;

      let movedBookmark: Bookmark | undefined;
      const withoutBookmark = updateFolder(root, sourceFolderId, (children) => {
        movedBookmark = children.find(
          (item): item is Bookmark => item.type === "bookmark" && item.id === bookmarkId
        );
        return children.filter((item) => item.type === "separator" || item.id !== bookmarkId);
      });

      if (!movedBookmark) return root;
      const bookmarkToMove = movedBookmark;
      return updateFolder(withoutBookmark, destinationFolderId, (children) => [...children, bookmarkToMove]);
    });
  }, [moveBookmarkInService]);

  return (
    <OcodoLinksContext.Provider
      value={{
        ocodoLinksRootFolder,
        getBookmarksByFolderName,
        getAvailableFolders,
        loading,
        error,
        folders,
        findFolderRecursive,
        setFolders,
        selectFromAvailableFoldersRef,
        selectFolders,
        toggleSelectFolders,
        showFolderTitles,
        setShowFolderTitles,
        editMode,
        setEditMode,
        deleteBookmark,
        moveBookmark,
      }}
    >
      {children}
    </OcodoLinksContext.Provider>
  );
};

export const useOcodoLinks = (): OcodoLinksContextType => {
  const context = useContext(OcodoLinksContext);
  if (context === undefined) {
    throw new Error('useOcodoLinks must be used within an OcodoLinksProvider');
  }
  return context;
};
