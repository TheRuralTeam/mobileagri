import React from 'react';
import { Redirect } from 'expo-router';
import { useUserRole } from '../context/RoleContext';

export default function Index() {
  const { isAuthenticated, isGuest } = useUserRole();
  return <Redirect href={isAuthenticated || isGuest ? '/home' : '/login'} />;
}