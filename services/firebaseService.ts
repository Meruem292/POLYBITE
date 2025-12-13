import { DateMeta, HistoryEntry } from '../types';

const DB_URL = "https://polybite-bf092-default-rtdb.firebaseio.com";

export interface SystemState {
  history: Record<string, HistoryEntry>;
  plasticBottleCount: number;
  trashIsFull: boolean;
  docking: boolean;
  dumpNow: boolean;
}

export const fetchSystemState = async (): Promise<SystemState> => {
  try {
    const res = await fetch(`${DB_URL}/.json`);
    if (!res.ok) throw new Error("Failed to fetch");
    const data = await res.json();
    return {
      history: data.history || {},
      plasticBottleCount: data.plasticBottleCount || 0,
      trashIsFull: data.trashIsFull || false,
      docking: data.docking || false,
      dumpNow: data.dumpNow || false
    };
  } catch (error) {
    console.error("Database fetch error:", error);
    return { history: {}, plasticBottleCount: 0, trashIsFull: false, docking: false, dumpNow: false };
  }
};

export const setTrashFullStatus = async (status: boolean): Promise<void> => {
    try {
        await fetch(`${DB_URL}/trashIsFull.json`, {
            method: 'PUT',
            body: JSON.stringify(status),
            headers: { 'Content-Type': 'application/json' }
        });
    } catch (e) {
        console.error("Error setting trash status", e);
    }
}

export const setDockingStatus = async (status: boolean): Promise<void> => {
    try {
        await fetch(`${DB_URL}/docking.json`, {
            method: 'PUT',
            body: JSON.stringify(status),
            headers: { 'Content-Type': 'application/json' }
        });
    } catch (e) {
        console.error("Error setting docking status", e);
    }
}

export const setDumpNowStatus = async (status: boolean): Promise<void> => {
    try {
        await fetch(`${DB_URL}/dumpNow.json`, {
            method: 'PUT',
            body: JSON.stringify(status),
            headers: { 'Content-Type': 'application/json' }
        });
    } catch (e) {
        console.error("Error setting dumpNow status", e);
    }
}

export const dumpBin = async (currentCount: number): Promise<void> => {
  // Trigger the dumpNow flag instead of trashIsFull
  await setDumpNowStatus(true);

  if (currentCount <= 0) return;

  const now = new Date();
  const entry: Omit<HistoryEntry, 'id'> = {
     dateMeta: {
       day: now.getDate(),
       month: now.getMonth() + 1, // JS months are 0-indexed
       weekDay: now.getDay(),
       year: now.getFullYear()
     },
     isoDate: now.toISOString(),
     plasticBottle: currentCount,
     timestamp: now.getTime()
  };

  try {
    // 1. Add to history
    await fetch(`${DB_URL}/history.json`, {
      method: 'POST',
      body: JSON.stringify(entry),
      headers: { 'Content-Type': 'application/json' }
    });

    // 2. Reset plasticBottleCount
    await fetch(`${DB_URL}/plasticBottleCount.json`, {
      method: 'PUT',
      body: JSON.stringify(0),
      headers: { 'Content-Type': 'application/json' }
    });
  } catch (error) {
    console.error("Dump error:", error);
    throw error;
  }
};