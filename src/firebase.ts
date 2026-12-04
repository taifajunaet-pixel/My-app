import { initializeApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signOut,
  onAuthStateChanged,
  type User,
} from 'firebase/auth';
import {
  getFirestore,
  doc,
  getDoc,
  getDocFromServer,
  getDocs,
  collection,
  query,
  where,
  onSnapshot,
  setDoc,
  updateDoc,
  deleteDoc,
  serverTimestamp,
  writeBatch,
  type Unsubscribe,
} from 'firebase/firestore';
import firebaseConfig from '../firebase-applet-config.json';
import type { ApiKeyItem, TelegramConfig, GeneratedClipItem } from './utils/clipperLogic';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);

const googleProvider = new GoogleAuthProvider();

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export async function testFirestoreConnection(): Promise<void> {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}

export async function signInWithGoogle(): Promise<User> {
  const credential = await signInWithPopup(auth, googleProvider);
  return credential.user;
}

export async function signOutCloud(): Promise<void> {
  await signOut(auth);
}

export function subscribeToAuth(callback: (user: User | null) => void): Unsubscribe {
  return onAuthStateChanged(auth, callback);
}

export function subscribeUserApiKeys(
  userId: string,
  onData: (keys: ApiKeyItem[]) => void,
  onError: (err: Error) => void
): Unsubscribe {
  const path = `users/${userId}/apiKeys`;
  const q = query(collection(db, path), where('userId', '==', userId));
  return onSnapshot(
    q,
    (snapshot) => {
      const items: ApiKeyItem[] = snapshot.docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          name: String(data.name ?? ''),
          provider: data.provider as ApiKeyItem['provider'],
          apiKey: String(data.apiKey ?? ''),
          isActive: Boolean(data.isActive),
        };
      });
      onData(items);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    }
  );
}

export async function saveApiKeyCloud(
  userId: string,
  keyItem: ApiKeyItem,
  _existingKeys: ApiKeyItem[]
): Promise<void> {
  const collectionPath = `users/${userId}/apiKeys`;
  const path = `${collectionPath}/${keyItem.id}`;
  try {
    const batch = writeBatch(db);
    if (keyItem.isActive) {
      const existingSnap = await getDocs(
        query(collection(db, collectionPath), where('userId', '==', userId))
      );
      for (const docSnap of existingSnap.docs) {
        if (docSnap.id !== keyItem.id && docSnap.data().isActive === true) {
          batch.update(doc(db, `${collectionPath}/${docSnap.id}`), {
            isActive: false,
            updatedAt: serverTimestamp(),
          });
        }
      }
    }
    const targetRef = doc(db, path);
    const existingDoc = await getDoc(targetRef);
    if (existingDoc.exists()) {
      batch.update(targetRef, {
        name: keyItem.name,
        provider: keyItem.provider,
        apiKey: keyItem.apiKey,
        isActive: keyItem.isActive,
        updatedAt: serverTimestamp(),
      });
    } else {
      batch.set(targetRef, {
        userId,
        name: keyItem.name,
        provider: keyItem.provider,
        apiKey: keyItem.apiKey,
        isActive: keyItem.isActive,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function setActiveApiKeyCloud(
  userId: string,
  targetId: string,
  _existingKeys: ApiKeyItem[]
): Promise<void> {
  const path = `users/${userId}/apiKeys`;
  try {
    const batch = writeBatch(db);
    const existingSnap = await getDocs(
      query(collection(db, path), where('userId', '==', userId))
    );
    for (const docSnap of existingSnap.docs) {
      const shouldBeActive = docSnap.id === targetId;
      if (Boolean(docSnap.data().isActive) !== shouldBeActive) {
        batch.update(doc(db, `${path}/${docSnap.id}`), {
          isActive: shouldBeActive,
          updatedAt: serverTimestamp(),
        });
      }
    }
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `${path}/${targetId}`);
  }
}

export async function deleteApiKeyCloud(userId: string, keyId: string): Promise<void> {
  const path = `users/${userId}/apiKeys/${keyId}`;
  try {
    await deleteDoc(doc(db, path));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export function subscribeTelegramSettings(
  userId: string,
  onData: (config: TelegramConfig | null) => void,
  onError: (err: Error) => void
): Unsubscribe {
  const path = `users/${userId}/settings/telegram`;
  return onSnapshot(
    doc(db, path),
    (snap) => {
      if (!snap.exists()) {
        onData(null);
        return;
      }
      const data = snap.data();
      onData({
        serverUrl: String(data.serverUrl ?? ''),
        botToken: String(data.botToken ?? ''),
        chatId: String(data.chatId ?? ''),
      });
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.GET, path);
      } catch (wrapped) {
        onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    }
  );
}

export async function saveTelegramSettingsCloud(
  userId: string,
  config: TelegramConfig
): Promise<void> {
  const path = `users/${userId}/settings/telegram`;
  try {
    await setDoc(doc(db, path), {
      userId,
      serverUrl: config.serverUrl.trim(),
      botToken: config.botToken.trim(),
      chatId: config.chatId.trim(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function saveGeneratedClipsCloud(
  userId: string,
  clips: GeneratedClipItem[]
): Promise<void> {
  const basePath = `users/${userId}/clips`;
  try {
    const batch = writeBatch(db);
    let ops = 0;
    for (const clip of clips) {
      const safeId = clip.id.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 100);
      const ref = doc(db, `${basePath}/${safeId}`);
      const snap = await getDoc(ref);
      if (snap.exists()) {
        batch.update(ref, {
          telegramSaved: Boolean(clip.telegramSaved),
          telegramMessageUrl: clip.telegramMessageUrl.slice(0, 1024),
        });
      } else {
        batch.set(ref, {
          userId,
          title: clip.title.slice(0, 160),
          youtubeUrl: clip.youtubeUrl.slice(0, 512),
          viralScore: Math.max(0, Math.min(100, Math.round(clip.viralScore))),
          timestamp: clip.timestamp.slice(0, 64),
          caption: clip.caption.slice(0, 500),
          thumbnailUrl: clip.thumbnailUrl.slice(0, 1024),
          downloadUrl: clip.downloadUrl.slice(0, 1024),
          telegramMessageUrl: clip.telegramMessageUrl.slice(0, 1024),
          telegramSaved: Boolean(clip.telegramSaved),
          format: clip.format,
          createdAt: serverTimestamp(),
        });
      }
      ops++;
    }
    if (ops > 0) {
      await batch.commit();
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, basePath);
  }
}

export async function updateClipTelegramStatusCloud(
  userId: string,
  clipId: string,
  telegramSaved: boolean,
  telegramMessageUrl: string
): Promise<void> {
  const safeId = clipId.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 100);
  const path = `users/${userId}/clips/${safeId}`;
  try {
    const ref = doc(db, path);
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      return;
    }
    await updateDoc(ref, {
      telegramSaved,
      telegramMessageUrl: telegramMessageUrl.slice(0, 1024),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}
