import { IAsync } from "../../api/event/IAsync";
import { HashMap } from "../../api/struct/HashMap";
import { ITimer } from "../../api/timer/ITimer";
import { E_ChatChannel } from "../../data/defs/chat/E_ChatChannel";
import { E_ChatParamNum } from "../../data/defs/chat/E_ChatParamNum";
import { E_ChatParamStr } from "../../data/defs/chat/E_ChatParamStr";
import { CDItem } from "../../data/excel/CDItem";
import { CDPet } from "../../data/excel/CDPet";
import { MyServer } from "../../data/MyServer";
import { SDChat } from "../../data/server/SDChat";
import { ChatMessage } from "../../data/struct/ChatMessage";
import { PlayerSnapshot } from "../../data/struct/PlayerSnapshot";
import { Proto } from "../../proto/Proto";
import { ColorUtils } from "../../utils/ColorUtils";
import { LanguageUtils } from "../../utils/LanguageUtils";
import { QualityUtils } from "../../utils/QualityUtils";

/**添加表情 */
export const EVENT_CHAT_ADD_EMOJI = 'EVENT_CHAT_ADD_EMOJI';

/**聊天表情转化类型 */
export const  enum switchType {
    editBox,
    RichText,
}

export abstract class WndChatTool {
    /**玩家信息列表 */
    public static playerSnapshotMap: HashMap<number, PlayerSnapshot> = new HashMap<number, PlayerSnapshot>();

    /**搜索打入的文字是否是表情包 是的话替换成富文本规定图片代码 */
    public static searchEmoji(str: string, type: switchType, emojiNum?: number): string {
        if (type === switchType.editBox) {
            for (let i = 0; i < emojiNum; ++i) {
                let targetStr = "emoji_" + (i + 1);
                let repStr = this.getEmojiStr("emoji_" + (i + 1), switchType.RichText);
                if (str.indexOf(targetStr) >= 0) {
                    str = str.replace(new RegExp(targetStr, "g"), repStr);
                }
            }
            return str;
        }

    }

    /**添加表情 */
    public static getEmojiStr(emoji: string, type: switchType): string {
        if (type == switchType.editBox) {
            return emoji;
        }
        return "<img src ='" + emoji + "'/>"
    }

    /**获取聊天记录 */
    public static getChatHis(type: E_ChatChannel, data: (ChatMessage | string)[], cb?: Function): void {
        /**需要拉取的玩家ID列表 */
        let playerIDlist: number[] = [];
        /**历史数据 */
        let hisData: ChatMessage[] = MyServer.chatMsgMap.get(type);

        for (let i = 0; i < hisData.length; ++i) {
            let info: ChatMessage = hisData[i];
            /**填充消息数据 */
            data.push(info);
            /**处理玩家信息  */
            if (type !== E_ChatChannel.System) {
                let youID: number = info.getParamNum(E_ChatParamNum.PlayerId);
                /*避免重复玩家ID */
                let isNone: boolean = playerIDlist.indexOf(youID) < 0;
                if (isNone) {
                    let playerInfo: PlayerSnapshot = this.playerSnapshotMap.get(youID);
                    /**玩家信息不存在才去拉取数据 */
                    if (!playerInfo) {
                        playerIDlist.push(0);
                        playerIDlist.push(youID);
                    }
                }
            }
        }
        /**系统聊天不需要处理玩家信息 */
        if (type == E_ChatChannel.System) {
            if (cb) {
                cb();
            }
            return;
        }
        /**不需要拉取数据 */
        if (playerIDlist.length <= 0) {
            if (cb) {
                cb();
            }
            return;
        }
        /**玩家数据列表 */
        if (playerIDlist.length > 0) {
            this.reqPlayerSnapshot(playerIDlist, this, (map: HashMap<number, PlayerSnapshot>) => {
                let info = map.getValues();
                for (let i = 0; i < info.length; ++i) {
                    this.playerSnapshotMap.put(info[i].playerId, info[i]);
                }
                if (cb) {
                    cb();
                }
            })
        }

    }

    /**获取玩家简易信息 */
    public static reqPlayerSnapshot(playerIDlist: number[], life: any, cb: Function) {
        IAsync.on(
            Proto.reqPlayerSnapshot(MyServer.sdPlayer.server.serverId, playerIDlist),
            life,
            (code: number, map: HashMap<number, PlayerSnapshot>, ids: number[]) => {
                if (0 === code) {
                    if (map.getValues().length > 0) {
                        if (cb) {
                            cb(map);
                        }
                    }
                }
                return true;
            }
        );
    }

    /**设置主页聊天按钮状态 */
    public static setMainChatStates(root: cc.Node) {
        let lb = root.getComponent(cc.RichText);
        let parent = root.parent.parent;
        parent.active = false;
        /**记录时间  -1不记录*/
        let count: number = -1;
        /**提示消失 */
        let clearStr = () => {
            count = -1;
            cc.tween(root)
                .to(0.4, { opacity: 0 })
                .call(() => {
                    lb.string = '';
                    parent.active = false;

                })
                .start();
        }
        /**计时 */
        ITimer.frameLoop(60, this, () => {
            if (count < 0) {
                return;
            }
            count++;
            if (count >= 5) {
                clearStr();
            }
        })
        /**收到其他玩家的消息 */
        IAsync.on(SDChat.CHAT_NEW_MSG_NOTIFY_EVENT, this, (msg: ChatMessage) => {
            if (!MyServer.chatHistroyLoaded) {
                return;
            }
            count = 0;
            /**频道 */
            let channel: number = msg.channel;
            /**服务器名 */
            let serverName: string = '';
            // if (channel == E_ChatChannel.System) {
            //     let nick = LanguageUtils.getV(2104);
            //     let chat = this.setSystemDataContent(msg);
            //     let targetStr = nick + ': ' + chat;
            //     lb.string = targetStr;
            // } else 
            if (channel == E_ChatChannel.Server) {
                parent.active = true;
                /**对方ID */
                let youID = msg.getParamNum(E_ChatParamNum.PlayerId);
                this.reqPlayerSnapshot([0, youID], lb.node, (map: HashMap<number, PlayerSnapshot>) => {
                    let nickname = map.getValues()[0].playerInfo.nickname;
                    /**聊天内容 */
                    let chat = msg.getParamStr(E_ChatParamNum.ContentId);
                    /**跨服需要显示服务器名称 */
                    if (channel == E_ChatChannel.World) {
                        serverName = this.getServerNameText(msg);
                    }
                    let targetStr = nickname + serverName + ': ' + chat;
                    lb.node.getComponent(cc.RichText).string = targetStr;
                })
                cc.tween(root)
                    .to(0.4, { opacity: 255 })
                    .start();
            }
        })
    }

    /**服务器名称描述 */
    public static getServerNameText(msg: ChatMessage): string {
        let serverName = ' [' + msg.getParamStr(E_ChatParamStr.ServerName) + ']';
        serverName = ColorUtils.addRichTextColor(serverName, '#fff887');
        return serverName;
    }

    /**系统聊天内容数据解析 */
    public static setSystemDataContent(message: ChatMessage) {
        let lotterDropFullInfo = message.getParamStr(E_ChatParamStr.LotterDropFullInfo);
        if (lotterDropFullInfo) {
            /**获取颜色字符串 */
            let getColorStr = (config: CDItem | CDPet): string => {
                let nameKey: number = config.name;
                let name: string = LanguageUtils.getV(nameKey);
                let qua: number = config.color;
                if (qua == 1) {
                    qua = 0;
                }
                let color: cc.Color = QualityUtils.getChatQualityColor(qua);

                let colorText: string = ColorUtils.addRichTextColor(name, color);
                return colorText;
            }
            let data = JSON.parse(lotterDropFullInfo);
            let targetStr: string = LanguageUtils.getV(2116);
            //召唤装备
            if (data.equip) {
                let values = data.equip[1];
                let str = '';
                for (let i = 0; i < values.length; ++i) {
                    let configID = values[i].configId;
                    let config = CDItem.getData(configID);
                    let pun = ((i == (values.length - 1)) ? '.' : '、')
                    str += (getColorStr(config) + pun);
                }
                targetStr = targetStr.replace('%s', str);
                return targetStr;
            }
            //宠物
            else if (data.pet) {
                let values = data.pet[1];
                let str = '';
                for (let i = 0; i < values.length; ++i) {
                    let configID = values[i].configId;
                    let config = CDPet.getData(configID);
                    let pun = ((i == (values.length - 1)) ? '.' : '、')
                    str += (getColorStr(config) + pun);
                }
                targetStr = targetStr.replace('%s', str);
                return targetStr;
            }
        }

        let keyArr: number[] = [2117, 2118, 2119, 2120];
        let paramKey: E_ChatParamNum[] = [
            E_ChatParamNum.PlayerNewLevel, E_ChatParamNum.PrayNewLevel,
            E_ChatParamNum.WordBossRank, E_ChatParamNum.ArenaRankIndex
        ];
        for (let i = 0; i < keyArr.length; ++i) {
            let param = message.getParamNum(paramKey[i]);
            if (param > 0) {
                let des = LanguageUtils.getV(keyArr[i]);
                des = des.replace('%s', param.toString());
                return des;
            }
        }
        return ''
    }

    /**是否是当天 */
    public static isSameDay(timeStampA: number, timeStampB: number): boolean {
        let dateA = new Date(timeStampA);
        let dateB = new Date(timeStampB);
        return (dateA.setHours(0, 0, 0, 0) == dateB.setHours(0, 0, 0, 0));
    }

    /**屏蔽敏感词汇 */
    public static shieldStr(str: string): string {
        str = str.replace(/你妈|逼|中华人民共和国|日你妈|傻逼|傻逼|中国|操|操你妈/g, (s) => {
            var str = "";
            for (var i = 0; i < s.length; i++) {
                str += "*";
            }
            return str;

        });
        return str;
    }
}