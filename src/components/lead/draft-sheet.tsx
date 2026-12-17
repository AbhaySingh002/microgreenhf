"use client"

import { Button } from "@/components/ui/button"
import {
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
} from "@/components/ui/drawer"

export type DraftSheetMode = "leave" | "discard"

interface DraftSheetProps {
  open: boolean
  mode: DraftSheetMode
  onOpenChange: (open: boolean) => void
  onKeepDraft: () => void
  onDiscardDraft: () => void
}

export function DraftSheet({
  open,
  mode,
  onOpenChange,
  onKeepDraft,
  onDiscardDraft,
}: DraftSheetProps) {
  const isDiscardOnly = mode === "discard"

  return (
    <Drawer open={open} onOpenChange={onOpenChange}>
      <DrawerContent>
        <DrawerHeader>
          <DrawerTitle>
            {isDiscardOnly ? "Discard saved draft?" : "Keep this draft?"}
          </DrawerTitle>
          <DrawerDescription>
            {isDiscardOnly
              ? "You will lose the details entered so far."
              : "Save your details to finish later, or discard them."}
          </DrawerDescription>
        </DrawerHeader>
        <DrawerFooter>
          {isDiscardOnly ? (
            <>
              <Button
                type="button"
                variant="destructive"
                onClick={onDiscardDraft}
              >
                Discard draft
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="ghost"
                onClick={() => onOpenChange(false)}
              >
                Cancel
              </Button>
            </>
          ) : (
            <>
              <Button type="button" onClick={onKeepDraft}>
                Keep draft
              </Button>
              <Button
                type="button"
                variant="destructive"
                onClick={onDiscardDraft}
              >
                Discard draft
              </Button>
            </>
          )}
        </DrawerFooter>
      </DrawerContent>
    </Drawer>
  )
}
