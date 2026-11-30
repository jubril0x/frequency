import { createFileRoute } from '@tanstack/react-router';
import { PersonalPage } from '@/features/radio/browse';
import { routeHead } from '@/features/radio/api';
export const Route = createFileRoute('/login')({ head: () => routeHead('Frequency account access', 'Account access for Frequency global radio discovery.'), component: () => <PersonalPage /> });
