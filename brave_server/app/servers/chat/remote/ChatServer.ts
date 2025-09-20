
import { Application, FrontendOrBackendSession } from "pinus";
import { E_ChatChannel } from "../../../data/defs/chat/E_ChatChannel";
import { SDChat } from "../../../data/server/SDChat";


export default function (app: Application) {
    return new ChatServer(app);
}


// UserRpc的命名空间自动合并
declare global {
    interface UserRpc {
        chat: {
            // 一次性定义一个类自动合并到UserRpc中
            ChatServer: RemoterClass<FrontendOrBackendSession, ChatServer>;
        };
    }
}


/**
 * 本服聊天
 */
export class ChatServer {

    constructor(private app: Application) {
    }


    /**
    * 添加在线玩家-指定类型
    * @param uid 
    * @param sid 
    * @param type
    * @param id
    */
    public async addTypeOnLine(
        uid: string,
        sid: string,
        type: E_ChatChannel,
        id: number,
        serverId: number
    ) {
        const channelName = SDChat.getTypeChannelName(type, serverId, id);
        await SDChat.addChannelMember(this.app, channelName, uid, sid, true);
    }


    /**
     * 移除在线玩家-指定类型
     * @param uid 
     * @param sid 
     * @param type 
     * @param id 
     * @param serverId 
     */
    public async removeTypeOnline(
        uid: string,
        sid: string,
        type: E_ChatChannel,
        id: number,
        serverId: number
    ) {
        const channelName = SDChat.getTypeChannelName(type, serverId, id);
        await SDChat.removeChannelMember(this.app, channelName, uid, sid);
    }


    /**
     * 推送消息
     * @param channelName 
     * @param route 
     * @param msg 
     * @param serverId 不可删，路由要用
     */
    public async notify(
        channelName: string,
        route: string,
        msg: any,
        serverId: number
    ) {
        const channelService = this.app.get("channelService");
        const channel = channelService.getChannel(channelName, false);
        if (channel) {
            channel.pushMessage(route, msg);
            return true;
        }
        return false;
    }
}