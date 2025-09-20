import { IAsync } from "../../api/event/IAsync";
import { Loader } from "../../api/io/Loader";
import { Button } from "../../api/nodes/button/Button";
import { NodeUtils } from "../../api/nodes/utils/NodeUtils";
import { ScrollViewConfiguration, ScrollViewUtils } from "../../api/nodes/utils/ScrollViewUtils";
import { ITimer } from "../../api/timer/ITimer";
import { E_ChatChannel } from "../../data/defs/chat/E_ChatChannel";
import { Proto } from "../../proto/Proto";
import { LanguageUtils } from "../../utils/LanguageUtils";
import { ComViewTabBtns } from "../com/layers/ComViewTabBtns";
import { PrefabUIWnd } from "../com/PrefabUIWnd";
import { WndChatPlayerInfo } from "./WndChatPlayerInfo";
import { MyServer } from "../../data/MyServer";
import { EVENT_CHAT_ADD_EMOJI, switchType, WndChatTool } from "./WndChatTool";
import { ChatMessage } from "../../data/struct/ChatMessage";
import { E_ChatParamNum } from "../../data/defs/chat/E_ChatParamNum";
import { SDChat } from "../../data/server/SDChat";
import { PlayerSnapshot } from "../../data/struct/PlayerSnapshot";
import { HashMap } from "../../api/struct/HashMap";
import { TimerUtils } from "../../api/timer/TimerUtils";
import { E_Date } from "../../api/timer/E_Date";
import { E_TimeConfig } from "../../data/defs/com/E_TimeConfig";

/**聊天 */
export class WndChat extends PrefabUIWnd {


    /**更新列表 */
    private UPDATE_VIEW: string = 'UPDATE_VIEW';
    private curSecType: number;
    /**初始化 */
    public init(): void {
        this.loadUIPrefab('chat/chat');

    }

    /**UI初始化 */
    protected initPrefabUI(node: cc.Node) {
        this.initTabBtnList();
        this.initEditBox();
        this.initEmojiVec();
        this.initScrollView();

    }

    /**切换聊天类型 */
    private initTabBtnList() {
        //页面切换按钮
        {
            let tabRoot = NodeUtils.getChildByName(this.prefabUINode, 'liaotian_andi_a');
            let send_btn = NodeUtils.getChildByName(this.prefabUINode, 'send_btn');
            let liaotian_andi_b = NodeUtils.getChildByName(this.prefabUINode, 'liaotian_andi_b');
            let view_tab_btns = NodeUtils.getChildByName(tabRoot, 'view_tab_btns');
            const names = [];
            const LanguageIdx: number[] = [2104, 2102, 2101, 2103];
            for (let i = 0; i < E_ChatChannel.EnumCount - 1; ++i) {
                let str = LanguageUtils.getV(LanguageIdx[i]);
                names[i] = str;
            }
            let tabBtnEventName = ComViewTabBtns.init(view_tab_btns, names);

            /**设置界面 */
            let setView = (type: number) => {
                let chatType = type + 1;
                liaotian_andi_b.active = chatType !== E_ChatChannel.System;
                send_btn.active = chatType !== E_ChatChannel.System;
                if (this.curSecType === chatType) {
                    return;
                }
                this.curSecType = chatType;
                IAsync.dispatch(this.UPDATE_VIEW);
            }
            //监听点击切换
            IAsync.on(tabBtnEventName, this, setView);
            //默认选中第一个
            ITimer.callLater(this, () => {
                IAsync.dispatch(tabBtnEventName, 0);
            });
        }
    }

    private initScrollView() {
        this.curSecType = E_ChatChannel.System;
        let rootNode = this.prefabUINode;
        let chatScroll_view_root = NodeUtils.getChildByName(rootNode, 'chatScroll_view_root');
        let item = NodeUtils.getChildByName(rootNode, 'chat_itemRoot');
        /**数据列表 */
        let dataList: (string | ChatMessage)[] = [];
        let playerInfoList: HashMap<number, PlayerSnapshot> = WndChatTool.playerSnapshotMap;
        WndChatTool.getChatHis(this.curSecType, dataList);
        //生成列表
        const getCellTypeID = (idx: number, typeID: number[]) => {
            if (idx >= 0 && idx < dataList.length) {
                typeID[0] = this.curSecType;
                typeID[1] = idx;
            }
            else {
                typeID[0] = -1;
                typeID[1] = -1;
            }
        };

        const updateCell = (type: number, idx: number, cell: cc.Node) => {
            let data: (string | ChatMessage) = dataList[idx];
            let selfRoot = NodeUtils.getChildByName(cell, 'chat_self');
            let youtRoot = NodeUtils.getChildByName(cell, 'chat_you');
            /**聊天内容 */
            let chatStr = null;
            /**目标节点 */
            let targetNode: cc.Node = null;
            /**发送世界节点 */
            let times_lb: cc.Node = null;
            let chatMessageInfo = data as ChatMessage;
            /**系统聊天 */
            if (type === E_ChatChannel.System) {
                targetNode = youtRoot;
                times_lb = NodeUtils.getChildByName(targetNode, 'times_lb');
                times_lb.active = false;
                selfRoot.active = false;
                youtRoot.active = true;
                WndChatTool.setSystemDataContent(chatMessageInfo)
                chatStr = WndChatTool.setSystemDataContent(chatMessageInfo);
                let headItem = NodeUtils.getChildByName(targetNode, 'headItem');
                let headId = 7;
                headItem.getComponent('headItem').initAttr(headId);
                let nickName = NodeUtils.getChildByName(headItem, 'nick');
                nickName.getComponent(cc.RichText).string = LanguageUtils.getV(2104);
            }
            /**其他类型聊天 */
            else {
                /**自己ID */
                let selfID = MyServer.sdPlayer.playerId;
                /**对方ID */
                let youID = chatMessageInfo.getParamNum(E_ChatParamNum.PlayerId);
                /**是否是自己发的记录 */
                let isSelf = selfID == youID ? true : false;
                /**聊天内容 */
                let chat: string = chatMessageInfo.getParamStr(E_ChatParamNum.ContentId);
                /**服务器名 */
                let serverName: string = '';
                if (type == E_ChatChannel.World) {
                    serverName = WndChatTool.getServerNameText(chatMessageInfo);;
                }
                chatStr = chat;
                selfRoot.active = isSelf;
                youtRoot.active = !isSelf;
                targetNode = isSelf ? selfRoot : youtRoot;
                times_lb = NodeUtils.getChildByName(targetNode, 'times_lb');
                times_lb.getComponent(cc.Label).string = '';
                /**玩家信息获取 */
                let playerInfo: PlayerSnapshot = playerInfoList ? playerInfoList.get(youID) : null;
                if (playerInfo) {
                    let headItem = NodeUtils.getChildByName(targetNode, 'headItem');
                    let snapshot = playerInfo.playerInfo;
                    let headId = snapshot.headIcon;
                    let nick = isSelf ? serverName + snapshot.nickname : snapshot.nickname + serverName;
                    headItem.getComponent('headItem').initAttr(headId);
                    let nickName = NodeUtils.getChildByName(headItem, 'nick');
                    nickName.getComponent(cc.RichText).string = nick;
                    Button.addDefaultListener(headItem, () => {
                        WndChatPlayerInfo.open(playerInfo);
                    });
                }
            }
            /**显示发送时间 */
            if (idx > 0) {
                let topMessage = dataList[idx - 1] as ChatMessage;
                let topCreateTime: number = topMessage.sendTime;
                let curTime = ITimer.getServerTime();
                let curCreateTime: number = chatMessageInfo.sendTime;
                let differ: number = curTime - curCreateTime;
                let betweenTime = curCreateTime - topCreateTime;
                let startType = E_Date.Hour;
                let endType = E_Date.Second;
                if (!WndChatTool.isSameDay(curCreateTime, curTime)) {
                    startType = E_Date.Year;
                }
                if (differ >= E_TimeConfig.Hour && betweenTime >= E_TimeConfig.Hour) {
                    times_lb.getComponent(cc.Label).string = TimerUtils.getTimeDateZoneDsc(startType, endType, curCreateTime);
                    ctrl.resetCapacity(dataList.length);
                }
            }


            let content = NodeUtils.getChildByName(targetNode, 'content');
            content.getComponent(cc.RichText).string = chatStr;
            let chatContentBg = NodeUtils.getChildByName(targetNode, 'chatContentBg');
            // chatContentBg.getComponent(cc.Layout).updateLayout();
            // targetNode.getComponent(cc.Layout).updateLayout();
            // cell.getComponent(cc.Layout).updateLayout();
            chatContentBg.width = content.width;
            chatContentBg.width >= 550 ? content.getComponent(cc.RichText).maxWidth = 550 : 0;
        };
        const innerViewConfig: ScrollViewConfiguration = { rowColSize: 1, cellDy: 4 };//initScrollToRightOrBottom: true,
        const ctrl = ScrollViewUtils.createCells(chatScroll_view_root, item, getCellTypeID, updateCell, undefined, innerViewConfig);
        ctrl.resetCapacity(dataList.length);

        /**滚到最底下 */
        let scrollToBotton = (visible?: boolean) => {
            if (dataList.length >= 7) {
                let update = () => {
                    scroll.scrollToBottom(0);
                }
                ITimer.frameLoop(1, chatScroll_view_root, update)
                ITimer.frameOnce(20, chatScroll_view_root, () => {
                    if (!visible) {
                        chatScroll_view_root.opacity = 255;
                    }
                    scroll.scrollToBottom(0);
                    ITimer.clear(chatScroll_view_root, update)
                });
            } else {
                if (!visible) {
                    chatScroll_view_root.opacity = 255;
                }
            }
        }
        IAsync.on(this.UPDATE_VIEW, chatScroll_view_root, (visible: boolean) => {
            chatScroll_view_root.opacity = 255;
            if (!visible) {
                chatScroll_view_root.opacity = 0;
            }
            dataList.length = 0;
            WndChatTool.getChatHis(this.curSecType, dataList, () => {
                ctrl.resetCapacity(dataList.length);
                ctrl.updateAll();
                scrollToBotton(visible);
            });
        });
        let send_btn = NodeUtils.getChildByName(rootNode, 'send_btn');
        let scroll = chatScroll_view_root.getComponentInChildren(cc.ScrollView);
        Button.addDefaultListener(send_btn, () => {
            let editboxNode = NodeUtils.getChildByName(rootNode, 'editBox')
            let chatRichNode = NodeUtils.getChildByName(editboxNode, 'content');
            let richTextLb = chatRichNode.getComponent(cc.RichText);
            let editbox = editboxNode.getComponent(cc.EditBox);
            /**聊天系统或者没打字不发送 */
            if (richTextLb.string.length <= 0 || this.curSecType === E_ChatChannel.System) {
                return;
            }
            /**发送消息 */
            let shieldStr = WndChatTool.shieldStr(richTextLb.string);
            IAsync.on(Proto.reqChatSend(this.curSecType, shieldStr), this, (code: number) => {
                richTextLb.string = '';
                editbox.string = '';
                return true;
            });
        })
        /**收到其他玩家的消息 */
        IAsync.on(SDChat.CHAT_NEW_MSG_NOTIFY_EVENT, this, (msg: ChatMessage) => {
            IAsync.dispatch(this.UPDATE_VIEW, true);
        });
        scrollToBotton();
    }

    /**输入框相关 */
    private initEditBox() {
        let rootNode = this.prefabUINode;
        let editboxNode = NodeUtils.getChildByName(rootNode, 'editBox')
        let chatRichNode = NodeUtils.getChildByName(editboxNode, 'content');
        let richTextLb = chatRichNode.getComponent(cc.RichText);
        let editbox = editboxNode.getComponent(cc.EditBox);
        let backBtn = NodeUtils.getChildByName(rootNode, 'back');
        Button.addDefaultListener(backBtn, () => {
            this.close();
        })
        IAsync.on(EVENT_CHAT_ADD_EMOJI, this, (name: string) => {
            let str = name;
            editbox.string += WndChatTool.getEmojiStr(str, switchType.editBox);
            richTextLb.string += WndChatTool.getEmojiStr(str, switchType.RichText);
            editbox.textLabel.node.active = false;
        })
        /**替换成富文本表情格式 */
        let searchEmoji = (str: string) => {
            Loader.loadRes('images/chat/emoji/emoji', cc.SpriteAtlas, (err: any, res: cc.SpriteAtlas) => {
                if (res) {
                    let spriteFrames = res.getSpriteFrames();
                    let lb = WndChatTool.searchEmoji(str, switchType.editBox, spriteFrames.length);
                    richTextLb.string = lb;

                }
            });
        }
        editbox.node.on('text-changed', (editBox: cc.EditBox) => {
            console.log('changed')
            searchEmoji(editBox.string);
        }, this);

        editbox.node.on('editing-did-ended', (editBox: cc.EditBox) => {
            console.log('ended')
            searchEmoji(editBox.string);
            editBox.textLabel.node.active = false;
            richTextLb.node.active = true;
        }, this);
        editbox.node.on('editing-did-began', (editBox: cc.EditBox) => {
            editBox.textLabel.node.active = true;;
            console.log('began')
            richTextLb.node.active = false;
        }, this);

    }
    /**表情列表 */
    private initEmojiVec() {
        let rootNode = this.prefabUINode;
        let emojiRoot = NodeUtils.getChildByName(rootNode, 'emojiRoot');
        let scrollRoot = NodeUtils.getChildByName(rootNode, 'scroll_view_root');
        let item = NodeUtils.getChildByName(emojiRoot, 'item');
        NodeUtils.touchNodesOutside([emojiRoot], emojiRoot, () => {
            emojiRoot.active = false;
        });
        let emojiNode = NodeUtils.getChildByName(rootNode, 'emojiBtn');
        Button.addDefaultListener(emojiNode, () => {
            emojiRoot.active = emojiRoot.active ? false : true;
        })
        let fullList = (spriteFrames: cc.SpriteFrame[]) => {
            //生成列表
            const getCellTypeID = (idx: number, typeID: number[]) => {
                if (idx >= 0 && idx < spriteFrames.length) {
                    typeID[0] = 0;
                    typeID[1] = idx;
                }
                else {
                    typeID[0] = -1;
                    typeID[1] = -1;
                }
            };

            const updateCell = (type: number, idx: number, cell: cc.Node) => {
                let sprite = cell.getComponent(cc.Sprite);
                sprite.spriteFrame = spriteFrames[idx];
                Button.addDefaultListener(cell, () => {
                    emojiRoot.active = false;
                    IAsync.dispatch(EVENT_CHAT_ADD_EMOJI, spriteFrames[idx].name);
                })
            };
            const innerViewConfig: ScrollViewConfiguration = { rowColSize: 7 };
            const ctrl = ScrollViewUtils.createCells(scrollRoot, item, getCellTypeID, updateCell, undefined, innerViewConfig);
            ctrl.resetCapacity(spriteFrames.length);
        }
        Loader.loadRes('images/chat/emoji/emoji', cc.SpriteAtlas, (err: any, res: cc.SpriteAtlas) => {
            if (res) {
                let spriteFrames = res.getSpriteFrames();
                fullList(spriteFrames);
            }

        });
    }

}