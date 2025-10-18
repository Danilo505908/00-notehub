import { useState } from 'react';
import toast, { Toaster } from 'react-hot-toast';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useDebounce } from 'use-debounce';

import { fetchNotes } from '../../services/noteService';
import type { FetchNotesParams, FetchNotesResponse } from '../../services/noteService';

import SearchBox from '../SearchBox/SearchBox';
import Pagination from '../Pagination/Pagination';
import NoteList from '../NoteList/NoteList';
import Modal from '../Modal/Modal';
import NoteForm from '../NoteForm/NoteForm';
import Loader from '../Loader/Loader';

import css from './App.module.css';

export const NOTES_QUERY_KEY = 'notes';

export default function App() {
  const [page, setPage] = useState<number>(1);
  const [search, setSearch] = useState<string>('');
  const [debouncedSearch] = useDebounce(search, 500);
  const [isModalOpen, setIsModalOpen] = useState(false);

  const queryClient = useQueryClient();
  const queryKey = [NOTES_QUERY_KEY, page, debouncedSearch];

  const { data, isLoading, isError, isFetching } = useQuery<FetchNotesResponse, Error>({
    queryKey,
    queryFn: () =>
      fetchNotes({
        page,
        perPage: 12,
        search: debouncedSearch,
      } as FetchNotesParams),
    placeholderData: (prev) => prev,
  });

  const handleCreateSuccess = async () => {
    setIsModalOpen(false);
    setPage(1); 
    await queryClient.invalidateQueries({ queryKey: [NOTES_QUERY_KEY] });
    toast.success('Note created');
  };

  const handleDeleteSuccess = async () => {
    await queryClient.invalidateQueries({ queryKey: [NOTES_QUERY_KEY] });
    toast.success('Note deleted');
  };

  return (
    <div className={css.app}>
      <Toaster position="top-center" />

      <header className={css.toolbar}>
        <SearchBox
          value={search}
          onChange={(v) => {
            setSearch(v);
            setPage(1);
          }}
        />
        {data?.totalPages && data.totalPages > 1 && (
          <Pagination
            totalPages={data.totalPages}
            currentPage={page}
            onPageChange={setPage}
          />
        )}
        <button
          className={css.createButton}
          onClick={() => setIsModalOpen(true)}
        >
          Create note +
        </button>
      </header>

      <main className={css.main}>
        {isError && <div className={css.error}>Failed to load notes.</div>}
        {(isLoading || !data) && <Loader />}
        {data?.notes && data.notes.length > 0 && (
          <>
            <NoteList notes={data.notes} onDeleteSuccess={handleDeleteSuccess} />
            {isFetching && <Loader small className={css.loaderAbovePagination} />}
          </>
        )}
        {data?.notes && data.notes.length === 0 && (
          <div className={css.empty}>No notes found.</div>
        )}
      </main>

      {isModalOpen && (
        <Modal onClose={() => setIsModalOpen(false)}>
          <NoteForm
            onCancel={() => setIsModalOpen(false)}
            onSuccess={handleCreateSuccess}
          />
        </Modal>
      )}
    </div>
  );
}

