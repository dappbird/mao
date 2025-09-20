import { Byte } from '../../api/io/Byte';
import { HashMap } from '../../api/struct/HashMap';
import { ITimer } from '../../api/timer/ITimer';
import { IAsync } from '../../api/event/IAsync';
import { MathUtils } from '../../api/math/MathUtils';



/**抽卡信息属性枚举*/
export const enum E_Lottery {
	/**已抽奖次数*/
	LOTTERY_TIMES_DAILY = 4,
	/**枚举数量*/
	EnumCount = 5
}


/**抽卡信息*/
export class Lottery {
	/**事件ID*/
	public static readonly EVENT_ID = 'STRUCT_DATA_LOTTERY_EVENT_ID';
	/**整体更新事件ID（部分只需要监听整体变化）*/
	public static readonly TOTAL_EVENT_ID = 'STRUCT_DATA_LOTTERY_TOTAL_EVENT_ID';
	/**缓存池*/
	private static POOL: Lottery[] = [];

	/**创建入口*/
	public static create(json?: string): Lottery {
		const c = this.POOL.pop() || new Lottery();
		c._destroyed = false;
		c.resetProperty();
		if (json) {
			c.parse(json);
		}
		return c;
	}


	/**已释放*/
	protected _destroyed = false;
	/**已抽奖次数 (uint32, uint16)*/
	protected _lotteryTimesDaily: HashMap<number, number> = null;


	/**构建函数-私有，防止外部创建*/
	private constructor() {
	}


	/**释放*/
	public destroy(): void {
		if (this._destroyed) {
			return;
		}
		this._destroyed = true;
		this.resetProperty(true);
		if (Lottery.POOL.indexOf(this) === -1) {
			Lottery.POOL.push(this);
		}
	}

	/**设置已抽奖次数*/
	public putLotteryTimesDaily(k: number, v: number): number {
		const ov = this._lotteryTimesDaily.put(k, v);
		return ov || 0;
	}


	/**获取已抽奖次数*/
	public getLotteryTimesDaily(k: number) {
		return this._lotteryTimesDaily.get(k) || 0;
	}


	/**删除已抽奖次数*/
	public removeLotteryTimesDaily(k: number): number {
		const ov = this._lotteryTimesDaily.remove(k);
		return ov || 0;
	}


	/**获取已抽奖次数映射表-键值(外部改变将导致出错，只能用于遍历)*/
	public getLotteryTimesDailyKeys(): number[] {
		return this._lotteryTimesDaily.getKeys();
	}


	/**获取已抽奖次数映射表-值(外部改变将导致出错，只能用于遍历)*/
	public getLotteryTimesDailyValues(): number[] {
		return this._lotteryTimesDaily.getValues();
	}


	/**清空已抽奖次数映射表*/
	public clearLotteryTimesDailyMap(): void {
		this._lotteryTimesDaily.clear();
	}



	/**通过枚举获取值*/
	public getV(k: E_Lottery): any {
		switch (k) {
			case E_Lottery.LOTTERY_TIMES_DAILY: return this._lotteryTimesDaily;
			default: return null;
		}
	}


	/**通过枚举设置值*/
	public setV(k: E_Lottery, v: any): void {
		switch (k) {
			case E_Lottery.LOTTERY_TIMES_DAILY: this._lotteryTimesDaily = v; break;
			default: break;
		}
	}


	/**初始化*/
	public resetProperty(fromDestroy = false): void {
		//已抽奖次数
		if (this._lotteryTimesDaily) {
			this._lotteryTimesDaily.clear();
		}
		else {
			this._lotteryTimesDaily = new HashMap<number, number>();
		}
	}


	/**序列化*/
	public stringify(toString: boolean): string | any {
		const json: any = {};
		if (this._lotteryTimesDaily.size() > 0) {
			const ks = this._lotteryTimesDaily.getKeys();
			const vs = this._lotteryTimesDaily.getValues();
			json.lotteryTimesDaily = [ks, vs];
		}

		return toString ? JSON.stringify(json) : json;
	}


	/**反序列化*/
	public parse(jsonv: string | any): this {
		this.resetProperty();
		if (!jsonv) {
			return this;
		}
		const json = typeof (jsonv) === 'string' ? JSON.parse(jsonv) : jsonv;
		if (json.lotteryTimesDaily) {
			const ks: number[] = json.lotteryTimesDaily[0];
			const vs: number[] = json.lotteryTimesDaily[1];
			if (ks && vs && ks.length === vs.length) {	//json
				this._lotteryTimesDaily.setKeyAndValueList(ks, vs);
			}
			else if (json.lotteryTimesDaily.getKeys && json.lotteryTimesDaily.getValues) {	//结构体
				const ks2 = json.lotteryTimesDaily.getKeys();
				const vs2 = json.lotteryTimesDaily.getValues();
				if (ks2 && vs2 && ks2.length === vs2.length) {
					for (let i = 0, len = vs2.length; i < len; i++) {
						this._lotteryTimesDaily.put(ks2[i], vs2[i]);	//重新添加，防止数据公用后被释放导致bug
					}
				}
			}
		}
		return this;
	}


	/**序列化-二进制*/
	public toBytes(byte: Byte): void {
		if (!byte) {
			return;
		}
		//已抽奖次数
		{
			const ks = this._lotteryTimesDaily.getKeys();
			const vs = this._lotteryTimesDaily.getValues();
			const len = ks.length;
			byte.writeUint16(len);
			for (let i = 0; i < len; i++) {
				byte.writeUint32(ks[i]);
				byte.writeUint16(vs[i]);
			}
		}
	}


	/**反序列化-二进制*/
	public fromBytes(byte: Byte): this {
		this.resetProperty();
		if (!byte) {
			return;
		}
		//已抽奖次数
		{
			const len = byte.readUint16();
			for (let i = 0; i < len; i++) {
				const k = byte.readUint32();
				const v = byte.readUint16();
				this._lotteryTimesDaily.put(k, v);
			}
		}
		return this;
	}


	/**克隆*/
	public clone(): Lottery {
		const byte = Byte.createFromPool();
		this.toBytes(byte);
		byte.pos = 0;
		const clonev = Lottery.create().fromBytes(byte);
		Byte.recoverToPool(byte);
		return clonev;
	}


	/**处理更新*/
	public processUpdate(jsonv: string): void {
		if (!jsonv) {
			return;
		}

		const eventID = Lottery.EVENT_ID;
		const us = JSON.parse(jsonv);

		for (let i = 0, len = us.length; i < len;) {
			const idx = us[i];

			//已抽奖次数
			if (idx === E_Lottery.LOTTERY_TIMES_DAILY) {
				const k: number = us[i + 1];
				const newv :number = us[i + 2];
				const oldv = this.putLotteryTimesDaily(k, newv);
				IAsync.dispatch(eventID, idx, k, newv, oldv);
				i += 3;
				continue;
			}

			console.error('[Struct Data] can not find enum in Lottery with idx = ' + idx + ', version maybe wrong.')
		}

		//全更事件
		ITimer.callLater(this, this.dispatchTotalUpdate);
	}


	/**比对不一致结果*/
	public getCompareInfo(other: Lottery): string {
		if (!other) {
			return null;
		}

		const updates: any[] = [];


		//已抽奖次数
		{
			const idx = E_Lottery.LOTTERY_TIMES_DAILY;
			const ks1 = this._lotteryTimesDaily.getKeys();
			const ks2 = other._lotteryTimesDaily.getKeys();
			const vs1 = this._lotteryTimesDaily.getValues();
			const vs2 = other._lotteryTimesDaily.getValues();
			const rs = MathUtils.intersectSortedArray(ks1, ks2, vs1, vs2);
			if (rs[0].length > 0) {
				const list = rs[0];
				for (let i = 0, len = list.length; i < len; i++) {
					const k = list[i];
					const newv = this.getLotteryTimesDaily(k);
					updates.push(idx, k, newv);
				}
			}
			if (rs[1].length > 0) {
				const list = rs[1];
				for (let i = 0, len = list.length; i < len; i++) {
					const k = list[i];
					const newv = this.getLotteryTimesDaily(k);
					updates.push(idx, k, newv);
				}
			}
			if (rs[2].length > 0) {
				const list = rs[2];
				for (let i = 0, len = list.length; i < len; i++) {
					updates.push(idx, list[i], 0);
				}
			}
		}

		const jsonv = updates.length === 0 ? null : JSON.stringify(updates);
		return jsonv;
	}


	/**全部更新*/
	protected dispatchTotalUpdate(): void {
		IAsync.dispatch(Lottery.TOTAL_EVENT_ID, this.getV(0));
	}

}
