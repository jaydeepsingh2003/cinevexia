'use client';

import { getAuth, signOut, updateProfile, type User } from 'firebase/auth';
import { useAuthState } from 'react-firebase-hooks/auth';
import { useFirebaseApp } from '@/firebase';
import { doc, setDoc, getFirestore, serverTimestamp } from 'firebase/firestore';

export function useUser() {
    const app = useFirebaseApp();
    const auth = getAuth(app);
    const [user, loading, error] = useAuthState(auth);

    return { user, isLoading: loading, error };
}

export async function updateUserProfile(user: User, data: { displayName?: string, photoURL?: string }) {
    const db = getFirestore();
    const userRef = doc(db, 'users', user.uid);
    
    await updateProfile(user, {
        displayName: data.displayName,
        photoURL: data.photoURL
    });
    
    await setDoc(userRef, {
        ...data,
        updatedAt: serverTimestamp(),
    }, { merge: true });
}


export function logout() {
    return signOut(getAuth());
}
