import { cookies } from "next/headers";
import { getDb, mutate, nextId } from "./db";
import { getCustomerById, getStaffById } from "./repo";
import type { Customer, Session, StaffUser } from "./types";

export const SESSION_COOKIE = "upak_sid";
const MAX_AGE = 60 * 60 * 24 * 30;

async function readSession(): Promise<Session | undefined> {
  const jar = await cookies();
  const sid = jar.get(SESSION_COOKIE)?.value;
  if (!sid) return undefined;
  return getDb().sessions.find((s) => s.id === sid);
}

export async function currentCustomer(): Promise<Customer | null> {
  const session = await readSession();
  if (!session || session.kind !== "customer") return null;
  const customer = getCustomerById(session.subjectId);
  return customer && customer.status === "active" ? customer : null;
}

export async function currentStaff(): Promise<StaffUser | null> {
  const session = await readSession();
  if (!session || session.kind !== "staff") return null;
  return getStaffById(session.subjectId) ?? null;
}

export async function startSession(kind: "customer" | "staff", subjectId: string) {
  const session: Session = {
    id: nextId("sess"),
    kind,
    subjectId,
    createdAt: new Date().toISOString(),
  };
  mutate((db) => {
    db.sessions.push(session);
    if (db.sessions.length > 500) db.sessions.splice(0, db.sessions.length - 500);
  });
  const jar = await cookies();
  jar.set(SESSION_COOKIE, session.id, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: MAX_AGE,
  });
  return session;
}

export async function endSession() {
  const jar = await cookies();
  const sid = jar.get(SESSION_COOKIE)?.value;
  if (sid) {
    mutate((db) => {
      const i = db.sessions.findIndex((s) => s.id === sid);
      if (i >= 0) db.sessions.splice(i, 1);
    });
  }
  jar.delete(SESSION_COOKIE);
}

export function canManageCatalog(staff: StaffUser | null): boolean {
  return !!staff && (staff.role === "admin" || staff.role === "content");
}

export function canManageOrders(staff: StaffUser | null): boolean {
  return !!staff && (staff.role === "admin" || staff.role === "manager");
}
