import { IUser } from "./AuthState";


export type AuthListenerType = (user: IUser | null) => void;
