'use client'

import { useCallback, useEffect, useState } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import toast from 'react-hot-toast';
import { ArrowDown, ArrowUp, ExternalLink, Plus, SearchX, Trash2, X, Youtube } from 'lucide-react';
import { useAppSelector } from '@/lib/hooks';
import { RootState } from '@/lib/store';
import { deleteData, getData, patchData, postData } from '@/utils/apiService';
import { IYoutubeChannel } from '@/interfaces/youtubeChannel.types';
import { formatDate } from '@/utils/formatDateAndTime';
import Spinner from '@/components/ui/Spinner';

const ENDPOINT = '/youtube-channel';

/** Settings tab: the YouTube channels shown in the dashboard's live strip. */
const YoutubeChannelsTable = () => {
    const t = useTranslations("SettingsPage.YoutubeChannelsPage");
    const locale = useLocale();
    const { loggedInUser: { token } } = useAppSelector((state: RootState) => state.authUser);

    const [channels, setChannels] = useState<IYoutubeChannel[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [busyId, setBusyId] = useState<string | null>(null);
    const [isAddOpen, setIsAddOpen] = useState(false);
    const [isAdding, setIsAdding] = useState(false);
    const [url, setUrl] = useState('');
    const [name, setName] = useState('');

    const load = useCallback(async () => {
        setIsLoading(true);
        const res: any = await getData<IYoutubeChannel[]>({ endpoint: ENDPOINT, token });
        if (res?.success) setChannels(res.data);
        else toast.error(res?.message || t("failed"));
        setIsLoading(false);
    }, [token, t]);

    useEffect(() => { load(); }, [load]);

    const handleAdd = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!url.trim() || isAdding) return;
        setIsAdding(true);
        const res: any = await postData<IYoutubeChannel>({ endpoint: ENDPOINT, token, data: { url: url.trim(), name: name.trim() || undefined } });
        setIsAdding(false);
        if (!res?.success) return toast.error(res?.message || t("failed"));
        toast.success(res.message);
        setChannels((prev) => [...prev, res.data]);
        setUrl('');
        setName('');
        setIsAddOpen(false);
    };

    const update = async (channel: IYoutubeChannel, data: Partial<Pick<IYoutubeChannel, 'isActive' | 'order' | 'name'>>) => {
        const res: any = await patchData<IYoutubeChannel>({ endpoint: `${ENDPOINT}/${channel._id}`, token, data });
        if (!res?.success) {
            toast.error(res?.message || t("failed"));
            return null;
        }
        return res.data as IYoutubeChannel;
    };

    const toggleActive = async (channel: IYoutubeChannel) => {
        setBusyId(channel._id);
        const updated = await update(channel, { isActive: !channel.isActive });
        if (updated) setChannels((prev) => prev.map((c) => (c._id === updated._id ? updated : c)));
        setBusyId(null);
    };

    /** Swap with the neighbour; orders are rewritten as 1..n so old duplicates cannot stall a move. */
    const move = async (index: number, dir: -1 | 1) => {
        const target = index + dir;
        if (target < 0 || target >= channels.length) return;
        const next = [...channels];
        [next[index], next[target]] = [next[target], next[index]];
        const renumbered = next.map((c, i) => ({ ...c, order: i + 1 }));
        setChannels(renumbered);
        setBusyId(channels[index]._id);
        const changed = renumbered.filter((c) => channels.find((o) => o._id === c._id)?.order !== c.order);
        const results = await Promise.all(changed.map((c) => update(c, { order: c.order })));
        if (results.some((r) => !r)) await load();
        setBusyId(null);
    };

    const handleDelete = async (channel: IYoutubeChannel) => {
        if (!window.confirm(t("confirmDelete", { name: channel.name }))) return;
        setBusyId(channel._id);
        const res: any = await deleteData<null>({ endpoint: `${ENDPOINT}/${channel._id}`, token });
        setBusyId(null);
        if (!res?.success) return toast.error(res?.message || t("failed"));
        toast.success(res.message);
        setChannels((prev) => prev.filter((c) => c._id !== channel._id));
    };

    return (
        <>
            <div className="flex gap-1 justify-between items-center mb-4 px-2">
                <h2 className="text-lg lg:text-xl font-semibold text-primary">
                    {t("totalChannels")}: <strong className='text-secondary'>{channels.length}</strong>
                </h2>
                <button
                    onClick={() => setIsAddOpen(true)}
                    className="text-base inline-flex items-center gap-1 px-1 lg:px-4 py-2 bg-secondary text-white rounded-md hover:bg-primary/90 transition-colors"
                >
                    <Plus size={16} />
                    {t("addChannel")}
                </button>
            </div>

            {isLoading && (
                <div className="flex flex-col items-center justify-center py-16 text-gray-500 bg-gray-50 rounded-lg">
                    <Spinner size="80px" />
                    <div className="mt-4 text-primary">{t("loading")}</div>
                </div>
            )}

            {!isLoading && channels.length === 0 && (
                <div className="flex flex-col items-center justify-center py-16 text-gray-500 bg-gray-50 rounded-lg">
                    <div className="flex items-center justify-center w-16 h-16 mb-4 bg-gray-100 rounded-full">
                        <SearchX className="w-8 h-8 text-gray-400" />
                    </div>
                    <div className="text-xl font-semibold mb-2 text-primary">{t("noChannels")}</div>
                    <div className="text-sm text-gray-500">{t("noChannelsHint")}</div>
                </div>
            )}

            {!isLoading && channels.length > 0 && (
                <table className={`${locale === 'en' ? 'text-left' : 'text-right'} w-full text-xs`}>
                    <thead className="text-xs text-primary uppercase bg-primary/20">
                        <tr>
                            <th scope="col" className="px-3 py-2">{t("order")}</th>
                            <th scope="col" className="px-3 py-2">{t("channel")}</th>
                            <th scope="col" className="px-3 py-2">{t("shownOnDashboard")}</th>
                            <th scope="col" className="px-3 py-2">{t("addedAt")}</th>
                            <th scope="col" className="px-3 py-2">{t("actions")}</th>
                        </tr>
                    </thead>
                    <tbody>
                        {channels.map((channel, idx) => (
                            <tr key={channel._id} className={`border-b hover:bg-gray-100 ${busyId === channel._id ? 'opacity-60' : ''}`}>
                                <td className="px-3 py-2">
                                    <div className="flex items-center gap-1">
                                        <span className="w-5 text-center font-semibold text-gray-700">{idx + 1}</span>
                                        <button
                                            onClick={() => move(idx, -1)}
                                            disabled={idx === 0 || !!busyId}
                                            title={t("moveUp")}
                                            className="rounded p-0.5 text-secondary hover:bg-gray-200 disabled:opacity-30"
                                        >
                                            <ArrowUp size={14} />
                                        </button>
                                        <button
                                            onClick={() => move(idx, 1)}
                                            disabled={idx === channels.length - 1 || !!busyId}
                                            title={t("moveDown")}
                                            className="rounded p-0.5 text-secondary hover:bg-gray-200 disabled:opacity-30"
                                        >
                                            <ArrowDown size={14} />
                                        </button>
                                    </div>
                                </td>
                                <th scope="row" className="px-3 py-2 font-medium text-gray-900">
                                    <div className="flex items-center gap-2">
                                        {channel.avatar
                                            ? <img src={channel.avatar} alt="" className="h-8 w-8 rounded-full object-cover" />
                                            : <span className="flex h-8 w-8 items-center justify-center rounded-full bg-red-50"><Youtube size={16} className="text-red-600" /></span>}
                                        <span>{channel.name}</span>
                                    </div>
                                </th>
                                <td className="px-3 py-2">
                                    <button
                                        role="switch"
                                        aria-checked={channel.isActive}
                                        onClick={() => toggleActive(channel)}
                                        disabled={busyId === channel._id}
                                        className={`inline-flex h-5 w-9 items-center rounded-full px-0.5 transition-colors ${channel.isActive ? 'justify-end bg-secondary' : 'justify-start bg-gray-300'}`}
                                    >
                                        <span className="inline-block h-4 w-4 rounded-full bg-white shadow" />
                                    </button>
                                </td>
                                <td className="px-3 py-2">
                                    {formatDate({ locale: 'ar', date: channel.createdAt, withTime: true })}
                                </td>
                                <td className="px-3 py-2">
                                    <div className="flex items-center gap-3">
                                        <a
                                            href={channel.url}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            title={t("openOnYoutube")}
                                            className="text-secondary hover:text-primary"
                                        >
                                            <ExternalLink size={15} />
                                        </a>
                                        <button
                                            onClick={() => handleDelete(channel)}
                                            disabled={busyId === channel._id}
                                            title={t("delete")}
                                            className="text-red-500 hover:text-red-700"
                                        >
                                            <Trash2 size={15} />
                                        </button>
                                    </div>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            )}

            {isAddOpen && (
                <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
                    <div className="bg-white rounded-lg p-6 w-full max-w-md relative">
                        <button onClick={() => setIsAddOpen(false)} className="absolute end-4 top-4 text-gray-500 hover:text-gray-700">
                            <X size={20} />
                        </button>
                        <h2 className="text-lg font-semibold mb-4 text-start">{t("addChannel")}</h2>
                        <form onSubmit={handleAdd} className="space-y-4">
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1 text-start">{t("channelUrl")}</label>
                                <input
                                    type="text"
                                    dir="ltr"
                                    value={url}
                                    onChange={(e) => setUrl(e.target.value)}
                                    className="w-full p-2 border border-gray-300 rounded-md"
                                    placeholder={t("channelUrlPlaceholder")}
                                    autoFocus
                                />
                                <p className="mt-1 text-xs text-gray-500 text-start">{t("channelUrlHint")}</p>
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1 text-start">{t("displayName")}</label>
                                <input
                                    type="text"
                                    value={name}
                                    onChange={(e) => setName(e.target.value)}
                                    className="w-full p-2 border border-gray-300 rounded-md text-start"
                                    placeholder={t("displayNamePlaceholder")}
                                />
                            </div>
                            <div className="flex justify-end gap-2">
                                <button type="button" onClick={() => setIsAddOpen(false)} className="px-4 py-2 text-gray-600 hover:text-gray-800" disabled={isAdding}>
                                    {t("cancelBtn")}
                                </button>
                                <button
                                    type="submit"
                                    disabled={!url.trim() || isAdding}
                                    className="px-4 py-2 bg-primary text-white rounded-md hover:bg-primary/90 disabled:opacity-50 disabled:cursor-not-allowed"
                                >
                                    {isAdding ? t("addBtnLoad") : t("addBtn")}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </>
    );
};

export default YoutubeChannelsTable;
