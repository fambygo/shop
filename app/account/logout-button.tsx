"use client"

import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog"
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field"
import { startProgress, stopProgress } from "@/lib/progress"
import { type SignOutScope } from "@supabase/supabase-js"
import { createClient } from "@/lib/supabase/client"
import { Checkbox } from "@/components/ui/checkbox"
import { Button } from "@/components/ui/button"
import { useRouter } from "next/navigation"
import { useState } from "react"
import { toast } from "sonner"

export function LogoutButton() {
  const router = useRouter()
  const [scope, setScope] = useState<SignOutScope>("local")
  const where = scope === "local" ? "this device" : scope === "others" ? "other devices" : "all devices"

  const logout = async () => {
    const supabase = createClient()
    startProgress()
    const { error } = await supabase.auth.signOut({ scope })
    if (error) {
      stopProgress()
      toast.error(error.message)
      return
    }
    toast.success(`Signed out from ${where}`)
    router.push("/")
  }

  return (
    <AlertDialog>
      <AlertDialogTrigger render={<Button variant="destructive" data-slot="button" />}>Sign Out</AlertDialogTrigger>
      <AlertDialogContent size="sm">
        <AlertDialogHeader>
          <AlertDialogTitle>Are you sure?</AlertDialogTitle>
          <AlertDialogDescription>You'll be signed out from {where}.</AlertDialogDescription>
        </AlertDialogHeader>
        <FieldGroup>
          <Field orientation="horizontal">
            <Checkbox id="others" checked={scope === "others"} onCheckedChange={(checked) => setScope(checked ? "others" : "local")} />
            <FieldLabel htmlFor="others">From other devices</FieldLabel>
          </Field>
          <Field orientation="horizontal">
            <Checkbox id="global" checked={scope === "global"} onCheckedChange={(checked) => setScope(checked ? "global" : "local")} />
            <FieldLabel htmlFor="global">From all devices</FieldLabel>
          </Field>
        </FieldGroup>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancel</AlertDialogCancel>
          <AlertDialogAction onClick={logout}>Confirm</AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
