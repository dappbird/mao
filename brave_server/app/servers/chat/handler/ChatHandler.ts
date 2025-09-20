import { Application, BackendSession } from "pinus";
import { ITimer } from "../../../api/timer/ITimer";
import { E_ChatChannel } from "../../../data/defs/chat/E_ChatChannel";
import { E_ChatParamNum } from "../../../data/defs/chat/E_ChatParamNum";
import { E_ChatParamStr } from "../../../data/defs/chat/E_ChatParamStr";
import { E_ChatSenderType } from "../../../data/defs/chat/E_ChatSenderType";
import { E_TimeConfig } from "../../../data/defs/com/E_TimeConfig";
import { E_MsgCode } from "../../../data/defs/proto/E_MsgCode";
import { SDChat } from "../../../data/server/SDChat";
import { SDPlayer } from "../../../data/server/SDPlayer";
import { SDServer } from "../../../data/server/SDServer";
import { ChatMessage } from "../../../data/struct/ChatMessage";
import { Player } from "../../../data/struct/Player";
import { ExceptionUtils } from "../../../utils/ExceptionUtils";


export default function (app: Application) {
    return new ChatHandler(app);
}


/**
 * 服务端战斗协议入口
 */
export class ChatHandler {

    /**服务器id数组 */
    public static readonly SERVER_ID_LIST_FLAG = '_server_id_list_';

    /**定时器 */
    protected timer: NodeJS.Timer = null;
    /**世界聊天(时间由小到大) */
    protected worldMessage: string[] = null;
    /**上次载入的时间 */
    protected lastLoadTime = 0;
    /**最新一条消息的key */
    protected lastChatLogKey: string = null;

    constructor(private app: Application) {

        const serverType = app.getServerType();
        if (serverType !== 'chat') {
            return;
        }

        //间隔更新世界聊天
        {
            this.worldMessage = [];
            this.timer = setInterval(async () => {
                await this.loadNewWorldMessage();
            }, 200);
        }
    }


    /**载入新聊天 */
    private async loadNewWorldMessage() {
        let list: string[] = null;
        try {
            list = await this.app.rpc.chat_world.ChatWorld.getNewMsgList(null, this.lastLoadTime, this.lastChatLogKey);
        }
        catch {
        }
        this.lastChatLogKey = null;
        if (!list || 0 === list.length) {
            return;
        }

        const key = list.pop();
        if (key !== '_noexist_') {
            this.lastChatLogKey = key;
        }

        for (let i = list.length - 1; i >= 0; i--) {
            if (this.worldMessage.indexOf(list[i]) === -1) {
                this.worldMessage.push(list[i]);
            }
            else {
                list.splice(i, 1);
            }
        }

        if (list.length <= 0) {
            return;
        }

        //更新时间
        {
            const msg = ChatMessage.create(list[0]);
            if (this.lastLoadTime < msg.sendTime) {
                this.lastLoadTime = msg.sendTime;
            }
            msg.destroy();
        }

        //消息反向，时间变成由低到高
        const len = list.length;
        if (len > 1) {
            const size = Math.floor(len / 2);
            let tmp: string = null;
            for (let i = 0; i < size; i++) {
                tmp = list[i];
                list[i] = list[len - 1 - i];
                list[len - 1 - i] = tmp;
            }
        }

        //通知
        {
            const channelService = this.app.get("channelService");
            const serverIdList: number[] = await SDServer.getActiveServerIdList(this.app, null);

            for (let i = 0; i < serverIdList.length; i++) {
                const serverId = serverIdList[i];
                const channelName = SDChat.getTypeChannelName(E_ChatChannel.Server, serverId, serverId);
                const channel = channelService.getChannel(channelName, false);
                if (channel) {
                    channel.pushMessage(SDChat.CHAT_NOTIFY_NAME, list);
                }
            }
        }
    }


    /**
     * 发送
     * @param msg 
     * @param session 
     * @returns 
     */
    public async send(msg: any, session: BackendSession) {

        const channel: E_ChatChannel = msg.channel;
        const content: string = msg.msg;

        if (channel < 0
            || channel > E_ChatChannel.EnumCount
            || channel === E_ChatChannel.System
            || !content
            || content.length < 1
            || content.length > 256) {
            return {
                c: E_MsgCode.ParamError
            };
        }

        return await SDPlayer.lockSelfProcess(this.app, session, async (player: Player) => {

            const nowTime: number = msg.time || ITimer.getServerTime();

            //发言太频繁
            const lastSendTime = player.chatManager.getLastSendTime(msg.channel);
            if (lastSendTime + E_TimeConfig.Second * 2 >= nowTime) {
                return ExceptionUtils.addMsgErrorInfo({
                    c: E_MsgCode.ChatSendTooQuick
                });
            }

            //合法性判定
            switch (channel) {

                case E_ChatChannel.World:
                    {
                        //消耗物品才能发言
                    }
                    break;

                case E_ChatChannel.Legion:
                    {
                        let exist = player.legion.legionId !== 0;
                        if (exist) {
                            //TODO 载入军团信息
                        }
                        if (!exist) {
                            return ExceptionUtils.addMsgErrorInfo({
                                c: E_MsgCode.ParamError
                            });
                        }
                    }
                    break;

                default:
                    break;
            }

            const chatMsg = await SDChat.getDefChatMessage(this.app, session, nowTime, channel, E_ChatSenderType.Player, player);
            chatMsg.putParamStr(E_ChatParamStr.Content, content);

            //分支处理
            switch (channel) {
                case E_ChatChannel.Legion:
                    {
                        chatMsg.putParamNum(E_ChatParamNum.LegionId, player.legion.legionId);
                    }
                    break;

                default:
                    break;
            }

            //发送成功
            player.chatManager.putLastSendTime(msg.channel, msg.sendTime);

            const code = await SDChat.sendComplete(this.app, session, chatMsg);
            if (0 !== code) {
                return ExceptionUtils.addMsgErrorInfo({
                    c: code
                });
            }

            //成功
            return {
                c: 0
            };
        });
    }


    /**
     * 获取所有聊天记录
     * @param msg 
     * @param session 
     * @returns 
     */
    public async getHistroy(msg: any, session: BackendSession) {

        return await SDPlayer.lockSelfProcess(this.app, session, async (player: Player) => {

            const serverId = player.server.serverId;
            const chatMsgList: string[][] = [];
            chatMsgList[E_ChatChannel.Unknown] = [];

            for (let ct = E_ChatChannel.Unknown + 1; ct < E_ChatChannel.EnumCount; ct++) {
                switch (ct) {
                    case E_ChatChannel.World:
                        chatMsgList[ct] = this.worldMessage;
                        break;

                    default:
                        {
                            const channelId = SDChat.getChannelIdByPlayer(ct, player);
                            const chatLogSetName = SDChat.getTypeChatLogSetName(ct, serverId, channelId);
                            const infos = await this.app.rpc.data.RedisUtils.zrevrange(session, serverId, chatLogSetName, 0, SDChat.CHAT_LOG_MAX_COUNT, false);
                            const list = chatMsgList[ct] = [];
                            if (infos) {
                                for (let i = infos.length - 1; i >= 0; i--) {
                                    const msg = await this.app.rpc.data.RedisUtils.getSS(session, serverId, infos[i]);
                                    if (msg && typeof (msg) === 'string' && msg.length > 0) {
                                        list.push(msg);
                                    }
                                }
                            }
                        }
                        break;
                }
            }

            //
            return {
                c: 0,
                list: chatMsgList
            }
        });
    }
}