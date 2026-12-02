import { t } from "i18next";
import type { UseFormReturn, FieldValues } from "react-hook-form";
import {
  FormField,
  FormItem,
  FormLabel,
  FormControl,
  FormMessage,
  Input,
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from "@renderer/components/ui";
import { LANGUAGES } from "@/constants";

export const ConversationFormTTS = (props: {
  form: UseFormReturn<FieldValues>;
  ttsProviders: any;
}) => {
  const { form, ttsProviders } = props;

  return (
    <FormField
          control={form.control}
          name="configuration.tts.language"
          render={({ field }) => (
            <FormItem>
              <FormLabel>{t("models.conversation.ttsLanguage")}</FormLabel>
              <Select
                onValueChange={field.onChange}
                defaultValue={field.value}
                value={field.value}
              >
                <FormControl>
                  <SelectTrigger>
                    <SelectValue placeholder={t("selectTtsLanguage")} />
                  </SelectTrigger>
                </FormControl>
                <SelectContent>
                  {LANGUAGES.map((lang) => (
                    <SelectItem key={lang.code} value={lang.code}>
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
