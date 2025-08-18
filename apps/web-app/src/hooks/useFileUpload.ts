import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { filesService } from "../services/files";
import { useToast } from "./useToast";

export const useFileUpload = () => {
  const { success, error } = useToast();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (file: File) => filesService.uploadFile(file),
    onSuccess: (_, file: File) => {
      success(`${file.name} uploaded successfully`);
      // Invalidate and refetch file list
      queryClient.invalidateQueries({ queryKey: ["user-files"] });
    },
    onError: (err: Error, file: File) => {
      error(`Failed to upload ${file.name}`, err.message);
    },
  });
};

export const useFileList = () => {
  return useQuery({
    queryKey: ["user-files"],
    queryFn: () => filesService.listFiles(),
    staleTime: 30 * 1000, // 30 seconds
    refetchOnMount: true,
  });
};

export const useFileDelete = () => {
  const { success, error } = useToast();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (filename: string) => filesService.deleteFile(filename),
    onSuccess: () => {
      success("File deleted successfully");
      // Invalidate and refetch file list
      queryClient.invalidateQueries({ queryKey: ["user-files"] });
    },
    onError: (err: Error) => {
      error("Failed to delete file", err.message);
    },
  });
};
