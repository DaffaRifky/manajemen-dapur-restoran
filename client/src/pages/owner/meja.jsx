import { useQuery } from "@tanstack/react-query";
import { ImageCard, Modal } from "../../components/cards";
import { getMeja } from "../../data/meja";
import { AddMejaForm, DeleteMejaForm, EditMejaForm } from "../../form/mejaForm";

export default function Meja() {
    const { data: mejaList = [], isLoading, isError, error } = useQuery({
        queryKey: ["meja"],
        queryFn: getMeja,
    });

    return (
        <>
            {isLoading ? (
                <div className="grid gap-6 grid-cols-2 xs:grid-cols-3 xl:grid-cols-5 mb-8 animate-pulse">
                    <ImageCard />
                    <ImageCard />
                    <ImageCard />
                    <ImageCard />
                    <ImageCard />
                    <ImageCard />
                </div>
            ) : isError ? (
                <p role="alert" className="mb-4 text-red-700">{error.message}</p>
            ) : (
                <div className="grid gap-6 grid-cols-2 xs:grid-cols-3 xl:grid-cols-5 mb-8">
                    {mejaList.map((meja) => {
                        const editModalId = `edit-meja-${meja.id}`;
                        const deleteModalId = `delete-meja-${meja.id}`;

                        return (
                            <div key={meja.id}>
                                <ImageCard
                                    table
                                    name={meja.name}
                                    subname={`Kapasitas: ${meja.chairs} kursi`}
                                    modalFor={editModalId}
                                />
                                <Modal modalFor={editModalId} title="Edit Meja">
                                    <EditMejaForm
                                        meja={meja}
                                        deleteModalId={deleteModalId}
                                        onSuccess={() => {
                                            const dialog = document.getElementById(editModalId);
                                            if (dialog instanceof HTMLDialogElement) dialog.close();
                                        }}
                                    />
                                </Modal>
                                <Modal modalFor={deleteModalId} title="Hapus Meja">
                                    <DeleteMejaForm
                                        meja={meja}
                                        onSuccess={() => {
                                            const dialog = document.getElementById(deleteModalId);
                                            if (dialog instanceof HTMLDialogElement) dialog.close();
                                        }}
                                    />
                                </Modal>
                            </div>
                        );
                    })}
                    <ImageCard addCard modalFor="add-meja" />
                </div>
            )}
            <Modal modalFor="add-meja" title="Tambah Meja">
                <AddMejaForm
                    onSuccess={() => {
                        const dialog = document.getElementById("add-meja");
                        if (dialog instanceof HTMLDialogElement) dialog.close();
                    }}
                />
            </Modal>
        </>
    );
}
