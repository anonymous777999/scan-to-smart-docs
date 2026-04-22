CREATE POLICY "Users can delete their own conversions"
ON public.conversions
FOR DELETE
USING (auth.uid() = user_id);