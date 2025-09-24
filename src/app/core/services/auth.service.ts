// src/app/core/services/auth.service.ts
import { Injectable } from '@angular/core';
import { firebaseAuth } from '../firebase.init';
import { createUserWithEmailAndPassword, signInWithEmailAndPassword, signOut, onAuthStateChanged, User } from 'firebase/auth';
import { BehaviorSubject } from 'rxjs';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private userSubject = new BehaviorSubject<User | null>(null);
  user$ = this.userSubject.asObservable();

  constructor() {
    onAuthStateChanged(firebaseAuth, user => this.userSubject.next(user));
  }

  async register(email: string, password: string) {
    const cred = await createUserWithEmailAndPassword(firebaseAuth, email, password);
    return cred.user;
  }

  async login(email: string, password: string) {
    const cred = await signInWithEmailAndPassword(firebaseAuth, email, password);
    return cred.user;
  }

  async logout() {
    await signOut(firebaseAuth);
  }

  getCurrentUser() {
    return this.userSubject.getValue();
  }
}
