"use client";
import { useEffect, useTransition } from "react";
import { useRouter } from "next/navigation";
import { RefreshCw } from "lucide-react";
import { buttonClass } from "@/components/ui";

/** Public campaign updates auto-refresh without a provider-specific realtime service. */
export function LiveRefresh({automatic}:{automatic:boolean}) {
  const router=useRouter();
  const [isPending, startTransition]=useTransition();
  useEffect(()=>{
    if(!automatic) return;
    const refresh=()=>{if(document.visibilityState==="visible") startTransition(()=>router.refresh());};
    const interval=window.setInterval(refresh,30000);
    return ()=>window.clearInterval(interval);
  },[automatic,router]);
  return <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
    <button type="button" disabled={isPending} onClick={()=>startTransition(()=>router.refresh())} className={buttonClass("ghost","sm")}>
      <RefreshCw aria-hidden="true" className={`size-4 ${isPending?"animate-spin":""}`}/>{isPending?"Checking…":"Refresh"}
    </button>
    
  </div>;
}
