
import {
  collection,
  getDocs
} from "firebase/firestore";

import { db } from "./config";

// Get all computer components
export const getComponents = async () => {
  const snapshot = await getDocs(
    collection(db, "components")
  );

  return snapshot.docs.map((doc) => ({
    id: doc.id,
    ...doc.data()
  }));
};
