import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';

import 'package:connectxgen_mobile/widgets/brand_mark.dart';

void main() {
  testWidgets('brand mark renders', (tester) async {
    await tester.pumpWidget(
      const MaterialApp(
        home: Scaffold(
          body: Center(child: BrandMark(size: 64)),
        ),
      ),
    );
    expect(find.byType(BrandMark), findsOneWidget);
  });
}
