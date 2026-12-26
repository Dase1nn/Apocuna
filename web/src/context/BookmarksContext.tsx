import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import {
  collection,
  deleteDoc,
  deleteField,
  doc,
  onSnapshot,
  serverTimestamp,
  setDoc,
  updateDoc,
  type DocumentData,
  type UpdateData,
} from "firebase/firestore";
import { useAuth } from "./AuthContext";
import { getFirebaseDb, isFirebaseConfigured } from "../lib/firebase";
import {
  makeBookmarkDocId,
  type BookmarkInput,
  type BookmarkItemType,
  type BookmarkRecord,
} from "../types/bookmark";

const DEMO_BOOKMARKS_STORAGE_KEY = "apocuna_demo_bookmarks_v1";

interface BookmarksContextValue {
  bookmarks: BookmarkRecord[];
  loading: boolean;
  error: string | null;
  isBookmarked: (itemType: BookmarkItemType, itemId: string) => boolean;
  getBookmark: (itemType: BookmarkItemType, itemId: string) => BookmarkRecord | undefined;
  toggleBookmark: (input: BookmarkInput) => Promise<boolean>;
  updateBookmarkMeta: (
    bookmarkId: string,
    patch: { folder?: string; notes?: string; title?: string }
  ) => Promise<void>;
  removeBookmark: (bookmarkId: string) => Promise<void>;
}

const BookmarksContext = createContext<BookmarksContextValue | null>(null);

function normalizeBookmarkUrl(raw?: string): string | undefined {
  if (!raw) return undefined;
  const trimmed = raw.trim();
  if (!trimmed) return undefined;
  let candidate = trimmed;
  if (candidate.startsWith("/")) {
    const origin =
      typeof window !== "undefined" && /^https?:\/\//.test(window.location.origin)
        ? window.location.origin
        : "https://apocuna.web.app";
    candidate = `${origin}${candidate}`;
  }
  if (
    candidate.length >= 8 &&
    candidate.length <= 600 &&
    /^https?:\/\/.+/.test(candidate)
  ) {
    return candidate;
  }
  return undefined;
}

function readDemoBookmarks(): BookmarkRecord[] {
  try {
    const raw = localStorage.getItem(DEMO_BOOKMARKS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as BookmarkRecord[]) : [];
  } catch {
    return [];
  }
}

function writeDemoBookmarks(items: BookmarkRecord[]): void {
  try {
    localStorage.setItem(DEMO_BOOKMARKS_STORAGE_KEY, JSON.stringify(items));
  } catch {
    // Ignore storage quota errors
  }
}

function toTimestampMs(val: unknown): number {
  if (!val) return 0;
  if (typeof val === "string") {
    const parsed = Date.parse(val);
    return Number.isNaN(parsed) ? 0 : parsed;
  }
  if (typeof val === "object" && val !== null) {
    const obj = val as { toMillis?: () => number; seconds?: number };
    if (typeof obj.toMillis === "function") return obj.toMillis();
    if (typeof obj.seconds === "number") return obj.seconds * 1000;
  }
  return 0;
}

function sortBookmarksDesc(list: BookmarkRecord[]): BookmarkRecord[] {
  return [...list].sort(
    (a, b) => toTimestampMs(b.updatedAt || b.createdAt) - toTimestampMs(a.updatedAt || a.createdAt)
  );
}

export const BookmarksProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, profile, openLoginModal, openOnboardingModal } = useAuth();
  const [bookmarks, setBookmarks] = useState<BookmarkRecord[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setError(null);

    if (!user) {
      setBookmarks([]);
      setLoading(false);
      return;
    }

    if (user.isDemo) {
      setBookmarks(sortBookmarksDesc(readDemoBookmarks()));
      setLoading(false);
      return;
    }

    if (!isFirebaseConfigured) {
      setBookmarks([]);
      setLoading(false);
      return;
    }

    const db = getFirebaseDb();
    if (!db) {
      setBookmarks([]);
      setLoading(false);
      return;
    }

    setLoading(true);
    const colRef = collection(db, "users", user.uid, "bookmarks");
    const unsubscribe = onSnapshot(
      colRef,
      (snapshot) => {
        const items: BookmarkRecord[] = [];
        snapshot.forEach((docSnap) => {
          const d = docSnap.data() as DocumentData;
          if (!d || typeof d.itemId !== "string" || typeof d.itemType !== "string") return;
          items.push({
            id: docSnap.id,
            uid: String(d.uid || user.uid),
            itemId: d.itemId,
            itemType: d.itemType as BookmarkItemType,
            title: String(d.title || "Elemento guardado"),
            url: typeof d.url === "string" ? d.url : undefined,
            folder: typeof d.folder === "string" ? d.folder : undefined,
            notes: typeof d.notes === "string" ? d.notes : undefined,
            tags: Array.isArray(d.tags) ? (d.tags as string[]) : undefined,
            createdAt: d.createdAt,
            updatedAt: d.updatedAt,
          });
        });
        setBookmarks(sortBookmarksDesc(items));
        setLoading(false);
      },
      (err) => {
        console.warn("[Apocuna] Error leyendo marcadores:", err);
        setError("No se pudieron sincronizar tus guardados.");
        setLoading(false);
      }
    );

    return () => unsubscribe();
  }, [user]);

  const byId = useMemo(() => {
    const map = new Map<string, BookmarkRecord>();
    for (const b of bookmarks) {
      map.set(b.id, b);
    }
    return map;
  }, [bookmarks]);

  const isBookmarked = useCallback(
    (itemType: BookmarkItemType, itemId: string) => {
      return byId.has(makeBookmarkDocId(itemType, itemId));
    },
    [byId]
  );

  const getBookmark = useCallback(
    (itemType: BookmarkItemType, itemId: string) => {
      return byId.get(makeBookmarkDocId(itemType, itemId));
    },
    [byId]
  );

  const removeBookmark = useCallback(
    async (bookmarkId: string) => {
      if (!user) return;
      setError(null);

      if (user.isDemo) {
        const next = bookmarks.filter((b) => b.id !== bookmarkId);
        writeDemoBookmarks(next);
        setBookmarks(next);
        return;
      }

      const db = getFirebaseDb();
      if (!db) return;
      await deleteDoc(doc(db, "users", user.uid, "bookmarks", bookmarkId));
    },
    [bookmarks, user]
  );

  const toggleBookmark = useCallback(
    async (input: BookmarkInput): Promise<boolean> => {
      if (!user) {
        openLoginModal();
        return false;
      }

      const safeItemId = input.itemId.trim().slice(0, 160);
      const safeTitle = (input.title || "Elemento de Apocuna").trim().slice(0, 300);
      if (!safeItemId || !safeTitle) return false;

      const bookmarkId = makeBookmarkDocId(input.itemType, safeItemId);
      const existing = byId.get(bookmarkId);

      if (existing) {
        await removeBookmark(bookmarkId);
        return false;
      }

      // firestore.rules checks userProfileExists(userId) on create
      if (!user.isDemo && !profile) {
        openOnboardingModal();
        return false;
      }

      setError(null);
      const safeUrl = normalizeBookmarkUrl(input.url);
      const safeFolder = input.folder?.trim().slice(0, 80) || undefined;
      const safeNotes = input.notes?.trim().slice(0, 2000);
      const safeTags = Array.isArray(input.tags)
        ? input.tags
            .map((t) => t.trim())
            .filter(Boolean)
            .slice(0, 10)
        : undefined;

      if (user.isDemo) {
        const nowIso = new Date().toISOString();
        const record: BookmarkRecord = {
          id: bookmarkId,
          uid: user.uid,
          itemId: safeItemId,
          itemType: input.itemType,
          title: safeTitle,
          ...(safeUrl ? { url: safeUrl } : {}),
          ...(safeFolder ? { folder: safeFolder } : {}),
          ...(safeNotes ? { notes: safeNotes } : {}),
          ...(safeTags && safeTags.length > 0 ? { tags: safeTags } : {}),
          createdAt: nowIso,
          updatedAt: nowIso,
        };
        const next = sortBookmarksDesc([record, ...bookmarks]);
        writeDemoBookmarks(next);
        setBookmarks(next);
        return true;
      }

      const db = getFirebaseDb();
      if (!db) {
        throw new Error("Firestore no está disponible en este entorno.");
      }

      const payload: Record<string, unknown> = {
        id: bookmarkId,
        uid: user.uid,
        itemId: safeItemId,
        itemType: input.itemType,
        title: safeTitle,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      if (safeUrl) payload.url = safeUrl;
      if (safeFolder) payload.folder = safeFolder;
      if (typeof safeNotes === "string" && safeNotes.length > 0) payload.notes = safeNotes;
      if (safeTags && safeTags.length > 0 && safeTags.join(",").length <= 300) {
        payload.tags = safeTags;
      }

      await setDoc(doc(db, "users", user.uid, "bookmarks", bookmarkId), payload);
      return true;
    },
    [bookmarks, byId, openLoginModal, openOnboardingModal, profile, removeBookmark, user]
  );

  const updateBookmarkMeta = useCallback(
    async (
      bookmarkId: string,
      patch: { folder?: string; notes?: string; title?: string }
    ) => {
      if (!user) return;
      const existing = byId.get(bookmarkId);
      if (!existing) return;
      setError(null);

      const cleanFolder = patch.folder !== undefined ? patch.folder.trim().slice(0, 80) : existing.folder;
      const cleanNotes = patch.notes !== undefined ? patch.notes.trim().slice(0, 2000) : existing.notes;
      const cleanTitle =
        patch.title !== undefined && patch.title.trim()
          ? patch.title.trim().slice(0, 300)
          : existing.title;

      if (user.isDemo) {
        const nowIso = new Date().toISOString();
        const next = bookmarks.map((b) => {
          if (b.id !== bookmarkId) return b;
          const updated: BookmarkRecord = {
            ...b,
            title: cleanTitle,
            updatedAt: nowIso,
          };
          if (cleanFolder) updated.folder = cleanFolder;
          else delete updated.folder;
          if (cleanNotes !== undefined) updated.notes = cleanNotes;
          return updated;
        });
        const sorted = sortBookmarksDesc(next);
        writeDemoBookmarks(sorted);
        setBookmarks(sorted);
        return;
      }

      const db = getFirebaseDb();
      if (!db) return;

      const updatePayload: UpdateData<DocumentData> = {
        title: cleanTitle,
        updatedAt: serverTimestamp(),
      };
      if (cleanFolder) updatePayload.folder = cleanFolder;
      else if (existing.folder) updatePayload.folder = deleteField();
      if (patch.notes !== undefined) {
        updatePayload.notes = cleanNotes || "";
      }

      await updateDoc(doc(db, "users", user.uid, "bookmarks", bookmarkId), updatePayload);
    },
    [bookmarks, byId, user]
  );

  const value = useMemo<BookmarksContextValue>(
    () => ({
      bookmarks,
      loading,
      error,
      isBookmarked,
      getBookmark,
      toggleBookmark,
      updateBookmarkMeta,
      removeBookmark,
    }),
    [
      bookmarks,
      loading,
      error,
      isBookmarked,
      getBookmark,
      toggleBookmark,
      updateBookmarkMeta,
      removeBookmark,
    ]
  );

  return <BookmarksContext.Provider value={value}>{children}</BookmarksContext.Provider>;
};

export function useBookmarks(): BookmarksContextValue {
  const ctx = useContext(BookmarksContext);
  if (!ctx) {
    throw new Error("useBookmarks debe utilizarse dentro de <BookmarksProvider>.");
  }
  return ctx;
}
