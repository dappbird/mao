import { AudioMgr } from "../../api/audio/AudioMgr";
import { IAsync } from "../../api/event/IAsync";
import { Loader } from "../../api/io/Loader";
import { Button } from "../../api/nodes/button/Button";
import { NodeUtils } from "../../api/nodes/utils/NodeUtils";
import { PageViewUtils } from "../../api/nodes/utils/PageViewUtils";
import { ITimer } from "../../api/timer/ITimer";
import { StringUtils } from "../../api/utils/StringUtils";
import { E_Consts } from "../../consts/Consts";
import { CDItem } from "../../data/excel/CDItem";
import { CDLotteryBase } from "../../data/excel/CDLotteryBase";
import { CELotteryBase } from "../../data/excel_extend/CELotteryBase";
import { MyServer } from "../../data/MyServer";
import { SDActivity } from "../../data/server/SDActivity";
import { MAX_LOTTERY_TIMES, SDLottery } from "../../data/server/SDLottery";
import { E_Lottery, Lottery } from "../../data/struct/Lottery";
import { E_PlayerInfo, PlayerInfo } from "../../data/struct/PlayerInfo";
import { E_AsyncEvent } from "../../game/E_AsyncEvent";
import { Proto } from "../../proto/Proto";
import { ColorUtils } from "../../utils/ColorUtils";
import { LanguageUtils } from "../../utils/LanguageUtils";
import { SuspendTip } from "../com/SuspendTip";
import { WndGetReward } from "../com/WndGetReward";
import { WndRuleTips } from "../com/WndRuleTips";
import { guideTool } from "../guide/guideTool";
import { WndIconUtils } from "../utils/WndIconUtils";
import WndPetLottery from "./WndPetLottery";
import { SDBag } from "../../data/server/SDBag";
import { SDPet } from "../../data/server/SDPet";
import { Spine } from "../../api/nodes/Spine";


enum lotteryType {
   jinbizhuangb = 1,
   zuanshizhuangb,
   chongwu,
}

/**
 * 抽卡界面
 */
export class LotteryPage extends cc.Node {

   public constructor(type: number, canScroll: boolean, node: cc.Node, prevNode: cc.Node) {
      super();
      NodeUtils.addDefaultWidget(this);
      node.zIndex = 1;
      this.addChild(node);

      prevNode.active = false;

      const typeList = CELotteryBase.typeMap.get(type);
      if (!typeList) {
         this.destroy();
         prevNode.active = true;
         SuspendTip.add('暂无活动');
         return;
      }

      //返回按钮
      {
         const btn = NodeUtils.getChildByName(node, 'btn_back');
         Button.addDefaultListener(btn, () => {
            this.destroy();
            prevNode.active = true;
         });
      }

      //规则
      {
         const btn = NodeUtils.getChildByName(node, 'btn_tip');
         Button.addDefaultListener(btn, () => {
            if (type === lotteryType.jinbizhuangb) {
               WndRuleTips.open(LanguageUtils.getV(700012));
            }
            else if (type === lotteryType.zuanshizhuangb) {
               WndRuleTips.open(LanguageUtils.getV(700013));
            }
            else if (type === lotteryType.chongwu) {
               WndRuleTips.open(LanguageUtils.getV(700014));
            }
         });
      }
      this.initPageView(typeList, canScroll, node, type);
   }


   /**
    * 翻页
    * @param node 
    */
   private initPageView(
      typeList: CDLotteryBase[],
      canScroll: boolean,
      node: cc.Node,
      type: number
   ): void {

      const prefab = NodeUtils.getChildByName(node, 'page_cell');
      prefab.active = false;

      const playerLevel = MyServer.sdPlayer.playerInfo.level;
      const lotteryList: CDLotteryBase[] = [];

      for (let i = 0, len = typeList.length; i < len; i++) {
         const config = typeList[i];
         if (config.activityID > 0 && !SDActivity.isOpen(MyServer.sdPlayer, config.activityID)) {
            continue;
         }
         lotteryList.push(config);
      }

      //留一个最符合的
      if (!canScroll && lotteryList.length > 1) {
         let sel = lotteryList[lotteryList.length - 1];
         for (let i = 0, len = lotteryList.length; i < len; i++) {
            if (lotteryList[i].level > playerLevel) {
               sel = lotteryList[i > 0 ? (i - 1) : 0];
               break;
            }
         }
         lotteryList.length = 0;
         lotteryList.push(sel);
      }


      //开始创建列表
      const getCellTypeID = (idx: number, typeID: number[]) => {
         if (idx >= 0 && idx < lotteryList.length) {
            typeID[0] = 0;
            typeID[1] = lotteryList[idx].id;
         }
         else {
            typeID[0] = -1;
            typeID[1] = -1;
         }
      };

      const enoughColor = ColorUtils.rgba(0xffffe3);
      const updateCell = (_, id: number, cell: cc.Node) => {
         const config = CDLotteryBase.getData(id);

         //背景图
         // {
         //    const bg = NodeUtils.getChildByName(cell, 'type_bg');
         //    if (config.background.length > 0) {
         //       Loader.loadDynamicSprite(bg, 'com_res/lottery/bg/' + config.background);
         //    }
         //    else {
         //       Loader.loadDynamicSprite(bg, 'com_res/lottery/bg/' + (config.id % 3 + 1));
         //    }
         // }

         //等级名称
         {
            const word = NodeUtils.getChildByName(cell, 'title_bg').children[0].getComponent(cc.Label);
            word.string = LanguageUtils.getV(config.levelName);
         }
         //名称
         {
            const word = NodeUtils.getChildByName(cell, 'type_details').children[1].getComponent(cc.Label);
            word.string = LanguageUtils.getV(config.name);
         }
         //描述
         {
            const word = NodeUtils.getChildByName(cell, 'type_desc').children[0].getComponent(cc.Label);
            word.string = LanguageUtils.getV(config.desc);
         }

         const itemConfig = CDItem.getData(config.costItem);
         IAsync.offCaller(cell);

         /**剩余次数 仅金币召唤显示 */
         {
            let remainNum = NodeUtils.getChildByName(cell, 'remainNum');
            remainNum.active = type === lotteryType.jinbizhuangb;
            if (type === lotteryType.jinbizhuangb) {
               let update = () => {
                  const useTimes = MyServer.sdPlayer.lottery.getLotteryTimesDaily(config.id);
                  let remain = config.limitid - useTimes;
                  remainNum.getComponent(cc.Label).string = LanguageUtils.getV(1105) + remain;
               }
               update();
               IAsync.on(Lottery.EVENT_ID, cell, (k: number) => {
                  if (k === E_Lottery.LOTTERY_TIMES_DAILY) {
                     update();
                  }
               });
            }
         }
         let sp = MyServer.sdPlayer;
         let getBagCapacity = (): number => {
            let bagNum = SDBag.getBagResidualCapacity(sp);
            if (type == lotteryType.chongwu) {
               bagNum = SDPet.getBagCapacity(MyServer.sdPlayer);
            }
            return bagNum;
         }
         //一次消耗
         {
            const icon = NodeUtils.getChildByName(cell, 'cost_one');
            const word = icon.children[0].getComponent(cc.Label);
            let path = WndIconUtils.getItemIconUrl(itemConfig);

            Loader.loadDynamicSprite(icon, path);
            word.string = StringUtils.getBigNumberShow(config.costNum);

            const btn = NodeUtils.getChildByName(cell, 'btn_one');
            Button.removeDefaultListener(btn);
            Button.addDefaultListener(btn, () => {
               let bagNum = getBagCapacity();
               if (bagNum >= 1) {
                  this.lottery(config, 1);
               } else {
                  SuspendTip.add(LanguageUtils.getV(620105));
               }



            });

            const update = () => {
               const num = MyServer.sdPlayer.getItemNum(config.costItem);
               const enough = num >= config.costNum;
               const levelok = MyServer.sdPlayer.playerInfo.level >= config.level;
               const ok = enough && levelok;
               word.node.color = enough ? enoughColor : cc.Color.RED;
               btn.gray = !ok;
            };
            update();
            IAsync.on(IAsync.getEventId(E_AsyncEvent.ItemNumUpdate), cell, (k: number) => {
               if (k === config.costItem) {
                  update();
               }
            });
            IAsync.on(PlayerInfo.EVENT_ID, cell, (k: number) => {
               if (k === E_PlayerInfo.LEVEL) {
                  update();
               }
            });
         }

         //多次消耗
         {
            const icon = NodeUtils.getChildByName(cell, 'cost_ten');
            const word = icon.children[0].getComponent(cc.Label);
            let path = WndIconUtils.getItemIconUrl(itemConfig);
            Loader.loadDynamicSprite(icon, path);
            word.string = StringUtils.getBigNumberShow(config.costNum * MAX_LOTTERY_TIMES);

            const btn = NodeUtils.getChildByName(cell, 'btn_ten');
            if (type === lotteryType.jinbizhuangb) {
               btn.name = guideTool.getGuideBtnNameByIdx(5);
            }
            Button.removeDefaultListener(btn);
            Button.addDefaultListener(btn, () => {
               let bagNum = getBagCapacity();
               if (bagNum >= MAX_LOTTERY_TIMES) {
                  this.lottery(config, MAX_LOTTERY_TIMES);
               } else {
                  SuspendTip.add(LanguageUtils.getV(620105));
               }

            });

            const update = () => {
               const num = MyServer.sdPlayer.getItemNum(config.costItem);
               const enough = num >= config.costNum * MAX_LOTTERY_TIMES;
               const levelok = MyServer.sdPlayer.playerInfo.level >= config.level;
               const ok = enough && levelok;
               word.node.color = enough ? enoughColor : cc.Color.RED;
               btn.gray = !ok;
            };
            update();
            IAsync.on(IAsync.getEventId(E_AsyncEvent.ItemNumUpdate), cell, (k: number) => {
               if (k === config.costItem) {
                  update();
               }
            });
            IAsync.on(PlayerInfo.EVENT_ID, cell, (k: number) => {
               if (k === E_PlayerInfo.LEVEL) {
                  update();
               }
            });
         }
      };

      //每页数量
      const ctrl = PageViewUtils.createCells(
         node,
         prefab,
         getCellTypeID,
         updateCell,
         {
            pageRowCount: 1,
            pageColCount: 1
         }
      );
      ctrl.resetCapacity(lotteryList.length);

      //滚动到一个最符合的
      const pageView = node.getComponentInChildren(cc.PageView);
      if (canScroll) {
         for (let i = 0, len = lotteryList.length; i < len; i++) {
            if (lotteryList[i].level > playerLevel) {
               if (i > 0) {
                  ITimer.callLater(node, () => {
                     pageView.scrollToPage(i - 1, 0);
                  });
               }
               break;
            }
         }
      }
      else {
         pageView.horizontal = false;
      }

      //左右两个箭头
      {
         const btn_prev = NodeUtils.getChildByName(node, 'btn_prev');
         const btn_next = NodeUtils.getChildByName(node, 'btn_next');
         if (canScroll) {
            btn_prev.active = true;
            btn_next.active = true;
            PageViewUtils.setCtrl(node, btn_prev, btn_next);
         }
         else {
            btn_prev.active = false;
            btn_next.active = false;
         }
      }

      this.initBg(type, node)
   }


   /**
    * 初始化背景图
    * @param showType 
    * @param targetNode 
    */
   private initBg(showType: number, targetNode: cc.Node) {
      let bgPath = '';
      let root = 'images/zhaohuan/'
      switch (showType) {
         case lotteryType.jinbizhuangb:
            bgPath = 'zhaohuan_bg_03';
            break;
         case lotteryType.chongwu:
            bgPath = 'zhaohuan_bg_01';
            Spine.createAsync('zhaohuanchongwu/zhaohuanchongwu', (sp: Spine) => {
               if (!sp) {
                  return;
               }
               sp.zIndex = 1;
               sp.name = 'sp';
               sp.y -= 115
               targetNode.addChild(sp);
               sp.play('zhaohuanchongwu', true);
            }, targetNode);
            break;
         case lotteryType.zuanshizhuangb:
            bgPath = 'zhaohuan_bg_02';
            break;
      }
      Loader.loadDynamicSprite(targetNode, root + bgPath);
   }


   /**
    * 抽奖
    * @param config 
    * @param times 
    */
   protected lottery(config: CDLotteryBase, times: number): void {
      const costInfo = [];
      costInfo[0] = config.costType;
      costInfo[1] = config.costItem;
      costInfo[2] = SDLottery.getCostItemNum(MyServer.sdPlayer, config, times);

      IAsync.on(Proto.reqLottery(times, config.id, costInfo), this, (code: number, drop: string, times, newPetIdList: number[]) => {
         if (0 === code) {
            if (lotteryType.chongwu == config.lotteryType) {
               WndPetLottery.open(drop, newPetIdList);
            }
            else {
               WndGetReward.open(drop);
               AudioMgr.play('lottery', null, false, E_Consts.EFFGROUP);
            }
         }
         return true;
      });
   }
}