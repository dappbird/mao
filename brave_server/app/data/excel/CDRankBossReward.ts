import { Byte } from '../../api/io/Byte';
import { HashMap } from '../../api/struct/HashMap';


export const enum E_CDRankBossReward {
	/**编号*/
	id,
	/**排名下限--<=*/
	rankLow,
	/**排名上限(符号>=)---1表示无限，参与奖*/
	rankUp,
	/**发送邮件id*/
	mailid,

	/**枚举数量*/
	EnumCount
}



export class CDRankBossReward{
	/**编号*/
	public id: number;
	/**排名下限--<=*/
	public rankLow: number;
	/**排名上限(符号>=)---1表示无限，参与奖*/
	public rankUp: number;
	/**发送邮件id*/
	public mailid: number;


	/**获取属性值*/
	public getAttr(idx: number): any {
		switch(idx) { 
			default: return;
			case E_CDRankBossReward.id: return this.id;
			case E_CDRankBossReward.rankLow: return this.rankLow;
			case E_CDRankBossReward.rankUp: return this.rankUp;
			case E_CDRankBossReward.mailid: return this.mailid;
		}
	}



	/**设置属性值*/
	public setAttr(idx: number, v: any): void {
		switch(idx) { 
			default: break;
			case E_CDRankBossReward.id: this.id = v; break;
			case E_CDRankBossReward.rankLow: this.rankLow = v; break;
			case E_CDRankBossReward.rankUp: this.rankUp = v; break;
			case E_CDRankBossReward.mailid: this.mailid = v; break;
		}
	}


	/**数据*/
	public static datas: HashMap<number, CDRankBossReward> = new HashMap<number, CDRankBossReward>();



	/**加载数据*/
	public static load(byte: Byte): void{
		const size = byte.readInt32();
		const list : CDRankBossReward[] = [];
		let i :number;

		for (i = 0; i < size; i++) {
			list[i] = new CDRankBossReward();
		}
		for (i = 0; i < size; i++) {
			list[i].id = byte.readInt32();
			this.datas.put(list[i].id, list[i]);
		}
		for (i = 0; i < size; i++) {
			list[i].rankLow = byte.readInt32();
		}
		for (i = 0; i < size; i++) {
			list[i].rankUp = byte.readInt32();
		}
		for (i = 0; i < size; i++) {
			list[i].mailid = byte.readInt32();
		}
	}


	/** 获取数据*/
	public static getData(id: number): CDRankBossReward{
		return this.datas ? this.datas.get(id) : null;
	}
}
