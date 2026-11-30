'use client';
import { Button } from '@/components/ui/button';
export default function ErrorPage({reset}:{error:Error;reset:()=>void}){return <div role="alert" className="page-width parcel-workspace grid justify-items-start gap-3"><h1 className="text-4xl">Unable to load this page.</h1><p>Please try again.</p><Button onClick={reset}>Try again</Button></div>;}
