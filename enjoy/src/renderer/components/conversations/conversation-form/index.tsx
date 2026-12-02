import * as z from "zod";
import { t } from "i18next";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
  Button,
  FormField,
  Form,
  FormItem,
  FormLabel,
  FormControl,
  FormMessage,
  Input,
  ScrollArea,
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
  toast,
} from "@renderer/components/ui";
import { useState, useEffect, useContext } from "react";
import {
  AppSettingsProviderContext,
  AISettingsProviderContext,
} from "@renderer/context";
import { LoaderIcon } from "lucide-react";
import { useNavigate } from "react-router-dom";
import {
  GPT_PROVIDERS,
  TTS_PROVIDERS,
  GPTShareButton,
  ConversationFormGPT,
  ConversationFormTTS,
} from "@renderer/components";

export const ConversationForm = (props: {
  conversation: Partial<ConversationType>;
  onFinish?: () => void;
}) => {
  const { conversation, onFinish } = props;
  const [submitting, setSubmitting] = useState<boolean>(false);
  const gptProviders = GPT_PROVIDERS, ttsProviders = TTS_PROVIDERS;
  const { EnjoyApp, learningLanguage } = useContext(AppSettingsProviderContext);
  const navigate = useNavigate();

  const conversationFormSchema = z.object({
    name: z.string().optional(),
    engine: z.literal("nimi"),
    configuration: z.object({
      type: z.enum(["gpt", "tts"]),
      model: z.string().optional(),
      baseUrl: z.string().optional(),
      roleDefinition: z.string().optional(),
      temperature: z.number().min(0).max(1).default(0.2),
      numberOfChoices: z.number().min(1).default(1),
      maxTokens: z.number().min(-1).default(2048),
      presencePenalty: z.number().min(-2).max(2).default(0),
      frequencyPenalty: z.number().min(-2).max(2).default(0),
      historyBufferSize: z.number().min(0).default(10),
      tts: z.object({
        language: z.string().default(learningLanguage).optional(),
        engine: z.literal("nimi"),
        model: z.string().default("nimi"),
        voice: z.string(),
        baseUrl: z.string().optional(),
      }),
    }),
  });

  const destroyConversation = async () => {
    if (!conversation.id) return;

    EnjoyApp.conversations.destroy(conversation.id).then(() => {
      navigate(`/conversations`);
    });
  };

  const config = conversation.configuration;
  const form = useForm<z.infer<typeof conversationFormSchema>>({
    resolver: zodResolver(conversationFormSchema),
    values: { name: conversation.name, engine: "nimi", configuration: {
      ...config, type: config?.type || "gpt", model: "nimi",
      tts: { engine: "nimi", model: "nimi", voice: "", language: config?.tts?.language || learningLanguage },
    } },
  });

  const onSubmit = async (data: z.infer<typeof conversationFormSchema>) => {
    let { name, engine, configuration } = data;
    setSubmitting(true);

    if (conversation?.id) {
      EnjoyApp.conversations
        .update(conversation.id, {
          name,
          engine, configuration,
        })
        .then(() => {
          onFinish && onFinish();
        })
        .finally(() => {
          setSubmitting(false);
        });
    } else {
      EnjoyApp.conversations
        .create({
          name,
          engine,
          configuration,
        })
        .then(() => {
          onFinish && onFinish();
        })
        .finally(() => {
          setSubmitting(false);
        });
    }
  };

  return (
    <Form {...form}>
      <form
        onSubmit={form.handleSubmit(onSubmit)}
        className="h-full flex flex-col pt-6"
        data-testid="conversation-form"
      >
        <div className="mb-4 px-6 flex items-center space-x-4">
          <div className="text-lg font-bold">
            {conversation.id ? t("editConversation") : t("startConversation")}
          </div>
          <GPTShareButton conversation={conversation} />
        </div>
        <ScrollArea className="flex-1 px-4">
          <div className="space-y-4 px-2 mb-6">
            <FormField
              control={form.control}
              name="name"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{t("models.conversation.name")}</FormLabel>
                  <Input value={field.value} onChange={field.onChange} />
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="configuration.type"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{t("models.conversation.type")}</FormLabel>
                  <Select
                    disabled={Boolean(conversation?.id)}
                    onValueChange={field.onChange}
                    value={field.value}
                  >
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder={t("selectAiType")} />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <SelectItem key="gpt" value="gpt">
                        GPT
                      </SelectItem>
                      <SelectItem key="tts" value="tts">
                        TTS
                      </SelectItem>
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />

            {form.watch("configuration.type") === "gpt" && (
              <ConversationFormGPT
                form={form}
                gptProviders={gptProviders}
                conversation={conversation}
              />
            )}

            <ConversationFormTTS form={form} ttsProviders={ttsProviders} />
          </div>
        </ScrollArea>

        <div className="flex justify-center space-x-4 py-6 px-6 border-t shadow">
          {conversation.id && (
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button
                  className="w-full h-12 text-destructive"
                  size="lg"
                  variant="secondary"
                >
                  {t("delete")}
                </Button>
              </AlertDialogTrigger>

              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>{t("deleteConversation")}</AlertDialogTitle>
                </AlertDialogHeader>
                <AlertDialogDescription>
                  {t("deleteConversationConfirmation")}
                </AlertDialogDescription>
                <AlertDialogFooter>
                  <AlertDialogCancel>{t("cancel")}</AlertDialogCancel>
                  <AlertDialogAction
                    className="bg-destructive hover:bg-destructive-hover"
                    onClick={destroyConversation}
                  >
                    {t("delete")}
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          )}

          <Button
            disabled={
              submitting || (conversation.id && !form.formState.isDirty)
            }
            className="w-full h-12"
            data-testid="conversation-form-submit"
            size="lg"
            type="submit"
          >
            {submitting && <LoaderIcon className="mr-2 animate-spin" />}
            {t("confirm")}
          </Button>
        </div>
      </form>
    </Form>
  );
};
