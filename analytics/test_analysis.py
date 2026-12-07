import unittest
import pandas as pd
from analyze import report_day,daily_rows,features_and_targets,FEATURES,threshold

class ExperimentChecks(unittest.TestCase):
    def make(self,statuses):
        return pd.DataFrame([dict(plant_id=1,task_id=10,day=pd.Timestamp('2026-07-15')+pd.Timedelta(days=i),status=s,conflict=False,source_count=1,source_ids=str(i),report_ids=str(i)) for i,s in enumerate(statuses)])
    def test_future_invariance(self):
        d=self.make([1,2,1,3,1]);a=features_and_targets(d);b=features_and_targets(d.iloc[:3]);pd.testing.assert_frame_equal(a.iloc[:3][FEATURES].reset_index(drop=True),b[FEATURES])
    def test_info_not_negative_and_not_skipped(self):
        a=features_and_targets(self.make([1,0,2,1]));self.assertTrue(pd.isna(a.iloc[0].target));self.assertEqual(a.iloc[1].target,0);self.assertEqual(len(a),3)
    def test_definition_change_resets_history(self):
        d=self.make([2,2,1]);d['epoch']=[1,1,2];a=features_and_targets(d)
        self.assertTrue(pd.isna(a.iloc[1].target));self.assertEqual(a.iloc[2].history_count,0);self.assertEqual(a.iloc[2].fault_fraction_7,0)
    def test_last_observation_censored(self):
        a=features_and_targets(self.make([1,2]));self.assertTrue(pd.isna(a.iloc[-1].target));self.assertEqual(a.iloc[0].target,1)
    def test_duplicates_and_conflicts(self):
        r=pd.DataFrame([dict(plant_id=1,task_id=1,day=pd.Timestamp('2026-07-15'),status=s,result_id=i,report_id=i) for i,s in enumerate([1,1])]);d=daily_rows(r);self.assertEqual(len(d),1);self.assertEqual(d.iloc[0].source_count,2)
        r.loc[1,'status']=2;self.assertTrue(daily_rows(r).iloc[0].conflict);self.assertEqual(daily_rows(r).iloc[0].status,-1)
    def test_prague_local_day(self):
        self.assertEqual(str(report_day('2026-07-14T23:30:00.000Z').date()),'2026-07-15');self.assertEqual(str(report_day('2026-07-14').date()),'2026-07-14')
    def test_seven_day_horizon(self):
        d=self.make([1,2]);d.loc[1,'day']=pd.Timestamp('2026-07-23');self.assertTrue(pd.isna(features_and_targets(d).iloc[0].target))
    def test_threshold_uses_supplied_validation(self):
        self.assertEqual(threshold([0,1,1],[.1,.3,.8]),.3)
if __name__=='__main__':unittest.main(verbosity=2)
