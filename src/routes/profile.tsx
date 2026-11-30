import { createFileRoute } from '@tanstack/react-router';
import { PersonalPage } from '@/features/radio/browse';
import { routeHead } from '@/features/radio/api';
export const Route = createFileRoute('/profile')({ head: () => routeHead('Your listening journey', 'Your Frequency profile and recently listened radio stations.'), component: () => <PersonalPage /> });
