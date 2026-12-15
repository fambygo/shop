"use client"

import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog"
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field"
import { type SignOutScope } from "@supabase/supabase-js"
import { createClient } from "@/lib/supabase/client"
import { Checkbox } from "@/components/ui/checkbox"
import { Button } from "@/components/ui/button"
import { useRouter } from "next/navigation"
import { useState } from "react"

export function LogoutButton() {
  const router = useRouter()
  const [ scope, setScope ] = useState<SignOutScope>("local")

  const logout = async () => {
    const supabase = createClient()
    await supabase.auth.signOut({ scope })
    router.push("/")
  }

  return (
    <AlertDialog>
      <AlertDialogTrigger render={<Button variant="secondary" />}>Sign Out</AlertDialogTrigger>
      <AlertDialogContent size="sm">
        <AlertDialogHeader>
          <AlertDialogTitle>Are you sure?</AlertDialogTitle>
          <AlertDialogDescription>You&apos;ll be signed out from {scope == "local" ?"this device": scope=="others"?"other devices":scope=="global"?"all devices":null}</AlertDialogDescription>
        </AlertDialogHeader>
        <FieldGroup>
          <Field orientation="horizontal">
            <Checkbox id="others" name="others" />
            <FieldLabel htmlFor="others">From other devices</FieldLabel>
          </Field>
          <Field orientation="horizontal">
            <Checkbox id="global" name="global" />
            <FieldLabel htmlFor="global">From all devices</FieldLabel>
          </Field>
        </FieldGroup>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancel</AlertDialogCancel>
          <AlertDialogAction>Confirm</AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
