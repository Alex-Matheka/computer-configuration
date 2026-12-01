
import {
  createUserWithEmailAndPassword,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signOut,
  updateProfile
} from "firebase/auth";

import { auth } from "./config";

export const registerUser = async (displayName, email, password) => {
  const credential = await createUserWithEmailAndPassword(auth, email, password);
  const name = displayName.trim();

  if (name) {
    await updateProfile(credential.user, { displayName: name });
  }

  return credential;
};

export const loginUser = (email, password) => {
  return signInWithEmailAndPassword(auth, email, password);
};

export const resetUserPassword = (email) => {
  return sendPasswordResetEmail(auth, email);
};

export const logoutUser = () => {
  return signOut(auth);
};
