import { ApiUtils } from '../../api/utils/ApiUtils';
import { Byte } from '../../api/io/Byte';
import { Loader } from '../../api/io/Loader';
import { ITimer } from '../../api/timer/ITimer';
import { CDLotteryBase } from './CDLotteryBase';
import { CDLotteryList } from './CDLotteryList';
import { CDLotteryDrop } from './CDLotteryDrop';
import { CDLotteryTurntable } from './CDLotteryTurntable';
import { CDUnitGlobal } from './CDUnitGlobal';
import { CDUnit } from './CDUnit';
import { CDMath } from './CDMath';
import { CDMissionMainLine } from './CDMissionMainLine';
import { CDMission } from './CDMission';
import { CDMissionCharge } from './CDMissionCharge';
import { CDMissionTrial } from './CDMissionTrial';
import { CDMissionRandom } from './CDMissionRandom';
import { CDStrength } from './CDStrength';
import { CDItemGlobal } from './CDItemGlobal';
import { CDItem } from './CDItem';
import { CDSettingsMultil } from './CDSettingsMultil';
import { CDSettingsHead } from './CDSettingsHead';
import { CDEquipmentGlobal } from './CDEquipmentGlobal';
import { CDEquipment } from './CDEquipment';
import { CDEquipmentRMath } from './CDEquipmentRMath';
import { CDEquipmentLevel } from './CDEquipmentLevel';
import { CDEquipmentColor } from './CDEquipmentColor';
import { CDEquipmentSuit } from './CDEquipmentSuit';
import { CDEquipmentChange } from './CDEquipmentChange';
import { CDEquipmentUpgrade } from './CDEquipmentUpgrade';
import { CDEquipmentStrengthen } from './CDEquipmentStrengthen';
import { CDEquipmentRune } from './CDEquipmentRune';
import { CDGem } from './CDGem';
import { CDGuideText } from './CDGuideText';
import { CDAudio } from './CDAudio';
import { CDHangUpGlobal } from './CDHangUpGlobal';
import { CDHangUp } from './CDHangUp';
import { CDSkillGlobal } from './CDSkillGlobal';
import { CDSkill } from './CDSkill';
import { CDSkillEffect } from './CDSkillEffect';
import { CDBuyTimes } from './CDBuyTimes';
import { CDBuyTimeLimit } from './CDBuyTimeLimit';
import { CDFunction } from './CDFunction';
import { CDFunctionUnlock } from './CDFunctionUnlock';
import { CDRankGlobal } from './CDRankGlobal';
import { CDRankBossReward } from './CDRankBossReward';
import { CDRankArenaReward } from './CDRankArenaReward';
import { CDLanguage } from './CDLanguage';
import { CDMail } from './CDMail';
import { CDDropGroup } from './CDDropGroup';
import { CDDrop } from './CDDrop';
import { CDDropSet } from './CDDropSet';
import { CDDropChoose } from './CDDropChoose';
import { CDPayGlobal } from './CDPayGlobal';
import { CDPayItem } from './CDPayItem';
import { CDPayItemFree } from './CDPayItemFree';
import { CDPayItemProduct } from './CDPayItemProduct';
import { CDPayItemCard } from './CDPayItemCard';
import { CDRandomEventGlobal } from './CDRandomEventGlobal';
import { CDRandomEvent } from './CDRandomEvent';
import { CDRandomEventEquipDrop } from './CDRandomEventEquipDrop';
import { CDPowerCalculation } from './CDPowerCalculation';
import { CDJump } from './CDJump';
import { CDActivityGlobal } from './CDActivityGlobal';
import { CDActivity } from './CDActivity';
import { CDStageGlobal } from './CDStageGlobal';
import { CDStage } from './CDStage';
import { CDStageMainChapter } from './CDStageMainChapter';
import { CDLordGlobal } from './CDLordGlobal';
import { CDUnitLv } from './CDUnitLv';
import { CDLordTraining } from './CDLordTraining';
import { CDLordPraySkill } from './CDLordPraySkill';
import { CDLordPraySkillLv } from './CDLordPraySkillLv';
import { CDLordTalent } from './CDLordTalent';
import { CDMonster } from './CDMonster';
import { CDMathx } from './CDMathx';
import { CDPetGlobal } from './CDPetGlobal';
import { CDPet } from './CDPet';
import { CDPetLv } from './CDPetLv';
import { CDPetRank } from './CDPetRank';
import { CDPetWake } from './CDPetWake';
import { CDPetWakeStage } from './CDPetWakeStage';
import { CDPetTeamUnlock } from './CDPetTeamUnlock';
import { CDArenaGlobal } from './CDArenaGlobal';
import { CDArenaRule } from './CDArenaRule';
import { CDArenaRobot } from './CDArenaRobot';
import { CDHandBookGlobal } from './CDHandBookGlobal';
import { CDHandBook } from './CDHandBook';
import { CDWelfareGlobal } from './CDWelfareGlobal';
import { CDWelfareSign } from './CDWelfareSign';
import { CDShopGlobal } from './CDShopGlobal';
import { CDShop } from './CDShop';
import { CDShopEquipmentLv } from './CDShopEquipmentLv';
import { CDShopGood } from './CDShopGood';
import { CDShopEquipmentPrice } from './CDShopEquipmentPrice';


/**excel数据读取入口*/
export class ExcelData {

	/**已加载数*/
	public static loadedCount = -1;
	/**需载数*/
	public static loadMaxCount = 90;
	/**加载中*/
	public static inLoading = false;
	/**回调列表*/
	public static callBackList: Function[] = [];

	/**读取excel数据*/
	public static loadData(callback?: Function): void {
		if (this.inLoading) {
			if (callback) {
				this.callBackList.push(callback);
			}
			return;
		}
		if (this.loadedCount >= this.loadMaxCount) {
			if (callback) {
				callback();
			}
			return;
		}

		this.inLoading = true;
		if (callback) {
			this.callBackList.push(callback);
		}

		Loader.load("data/" + ApiUtils.ConfigVersion, (data: any) => {
			const byte = new Byte(data);
			this.loadedCount = 0;
			ITimer.frameLoop(1, this, () => {
				switch(this.loadedCount)
				{
					default:
						{
							this.inLoading = false;
							ITimer.clearAll(this);
							for (let i = 0; i < this.callBackList.length; i++) {
								this.callBackList[i]();
							}
						}
						break;
					case 0:
						CDLotteryBase.load(byte);
						break;
					case 1:
						CDLotteryList.load(byte);
						break;
					case 2:
						CDLotteryDrop.load(byte);
						break;
					case 3:
						CDLotteryTurntable.load(byte);
						break;
					case 4:
						CDUnitGlobal.load(byte);
						break;
					case 5:
						CDUnit.load(byte);
						break;
					case 6:
						CDMath.load(byte);
						break;
					case 7:
						CDMissionMainLine.load(byte);
						break;
					case 8:
						CDMission.load(byte);
						break;
					case 9:
						CDMissionCharge.load(byte);
						break;
					case 10:
						CDMissionTrial.load(byte);
						break;
					case 11:
						CDMissionRandom.load(byte);
						break;
					case 12:
						CDStrength.load(byte);
						break;
					case 13:
						CDItemGlobal.load(byte);
						break;
					case 14:
						CDItem.load(byte);
						break;
					case 15:
						CDSettingsMultil.load(byte);
						break;
					case 16:
						CDSettingsHead.load(byte);
						break;
					case 17:
						CDEquipmentGlobal.load(byte);
						break;
					case 18:
						CDEquipment.load(byte);
						break;
					case 19:
						CDEquipmentRMath.load(byte);
						break;
					case 20:
						CDEquipmentLevel.load(byte);
						break;
					case 21:
						CDEquipmentColor.load(byte);
						break;
					case 22:
						CDEquipmentSuit.load(byte);
						break;
					case 23:
						CDEquipmentChange.load(byte);
						break;
					case 24:
						CDEquipmentUpgrade.load(byte);
						break;
					case 25:
						CDEquipmentStrengthen.load(byte);
						break;
					case 26:
						CDEquipmentRune.load(byte);
						break;
					case 27:
						CDGem.load(byte);
						break;
					case 28:
						CDGuideText.load(byte);
						break;
					case 29:
						CDAudio.load(byte);
						break;
					case 30:
						CDHangUpGlobal.load(byte);
						break;
					case 31:
						CDHangUp.load(byte);
						break;
					case 32:
						CDSkillGlobal.load(byte);
						break;
					case 33:
						CDSkill.load(byte);
						break;
					case 34:
						CDSkillEffect.load(byte);
						break;
					case 35:
						CDBuyTimes.load(byte);
						break;
					case 36:
						CDBuyTimeLimit.load(byte);
						break;
					case 37:
						CDFunction.load(byte);
						break;
					case 38:
						CDFunctionUnlock.load(byte);
						break;
					case 39:
						CDRankGlobal.load(byte);
						break;
					case 40:
						CDRankBossReward.load(byte);
						break;
					case 41:
						CDRankArenaReward.load(byte);
						break;
					case 42:
						CDLanguage.load(byte);
						break;
					case 43:
						CDMail.load(byte);
						break;
					case 44:
						CDDropGroup.load(byte);
						break;
					case 45:
						CDDrop.load(byte);
						break;
					case 46:
						CDDropSet.load(byte);
						break;
					case 47:
						CDDropChoose.load(byte);
						break;
					case 48:
						CDPayGlobal.load(byte);
						break;
					case 49:
						CDPayItem.load(byte);
						break;
					case 50:
						CDPayItemFree.load(byte);
						break;
					case 51:
						CDPayItemProduct.load(byte);
						break;
					case 52:
						CDPayItemCard.load(byte);
						break;
					case 53:
						CDRandomEventGlobal.load(byte);
						break;
					case 54:
						CDRandomEvent.load(byte);
						break;
					case 55:
						CDRandomEventEquipDrop.load(byte);
						break;
					case 56:
						CDPowerCalculation.load(byte);
						break;
					case 57:
						CDJump.load(byte);
						break;
					case 58:
						CDActivityGlobal.load(byte);
						break;
					case 59:
						CDActivity.load(byte);
						break;
					case 60:
						CDStageGlobal.load(byte);
						break;
					case 61:
						CDStage.load(byte);
						break;
					case 62:
						CDStageMainChapter.load(byte);
						break;
					case 63:
						CDLordGlobal.load(byte);
						break;
					case 64:
						CDUnitLv.load(byte);
						break;
					case 65:
						CDLordTraining.load(byte);
						break;
					case 66:
						CDLordPraySkill.load(byte);
						break;
					case 67:
						CDLordPraySkillLv.load(byte);
						break;
					case 68:
						CDLordTalent.load(byte);
						break;
					case 69:
						CDMonster.load(byte);
						break;
					case 70:
						CDMathx.load(byte);
						break;
					case 71:
						CDPetGlobal.load(byte);
						break;
					case 72:
						CDPet.load(byte);
						break;
					case 73:
						CDPetLv.load(byte);
						break;
					case 74:
						CDPetRank.load(byte);
						break;
					case 75:
						CDPetWake.load(byte);
						break;
					case 76:
						CDPetWakeStage.load(byte);
						break;
					case 77:
						CDPetTeamUnlock.load(byte);
						break;
					case 78:
						CDArenaGlobal.load(byte);
						break;
					case 79:
						CDArenaRule.load(byte);
						break;
					case 80:
						CDArenaRobot.load(byte);
						break;
					case 81:
						CDHandBookGlobal.load(byte);
						break;
					case 82:
						CDHandBook.load(byte);
						break;
					case 83:
						CDWelfareGlobal.load(byte);
						break;
					case 84:
						CDWelfareSign.load(byte);
						break;
					case 85:
						CDShopGlobal.load(byte);
						break;
					case 86:
						CDShop.load(byte);
						break;
					case 87:
						CDShopEquipmentLv.load(byte);
						break;
					case 88:
						CDShopGood.load(byte);
						break;
					case 89:
						CDShopEquipmentPrice.load(byte);
						break;
				}
				this.loadedCount++;
			});
		});
	}
}
