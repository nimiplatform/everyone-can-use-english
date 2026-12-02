import type { UseFormReturn, FieldValues } from "react-hook-form";
import {
  FormField,
  FormItem,
  FormLabel,
  FormControl,
  FormMessage,
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from "@renderer/components/ui";
import { LANGUAGES } from "@/constants";
import { t } from "i18next";
import { useContext } from "react";
import { AISettingsProviderContext } from "@renderer/context";

export const TTSForm = (props: { form: UseFormReturn<FieldValues> }) => {
  const { form } = props;
  const { ttsProviders } = useContext(AISettingsProviderContext);

  return (
    <FormField
        control={form.control}
        name="config.tts.language"
        render={({ field }) => (
          <FormItem>
            <FormLabel>{t("tts.language")}</FormLabel>
            <Select
              required
              value={field.value as string}
              onValueChange={field.onChange}
            >
              <SelectTrigger className="text-xs">
                <SelectValue placeholder={t("selectTtsLanguage")} />
              </SelectTrigger>
              <SelectContent>
                {LANGUAGES.map((lang) => (
                  <SelectItem
                    className="text-xs"
                    value={lang.code}
                    key={lang.code}
                  >
                    {lang.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <FormMessage />
          </FormItem>
        )}
      />
  );
};
